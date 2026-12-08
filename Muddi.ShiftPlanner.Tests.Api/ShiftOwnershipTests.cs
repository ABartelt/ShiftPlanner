using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Muddi.ShiftPlanner.Server.Database.Contexts;
using Xunit;

namespace Muddi.ShiftPlanner.Tests.Api;

/// <summary>
/// Members (editor/viewer) may only book, change and export their own shifts; acting for somebody else is
/// reserved for admins. Self-registration hands out the editor role, so these checks are the only thing
/// between a fresh account and other people's shifts.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class ShiftOwnershipTests
{
	private const string Member = "editor,viewer";
	private static readonly Guid Caller = new("77777777-7777-7777-7777-777777777777");
	private static readonly Guid SomeoneElse = new("88888888-8888-8888-8888-888888888888");

	private readonly ApiFactory _factory;

	public ShiftOwnershipTests(ApiFactory factory)
	{
		_factory = factory;
	}

	private static object Booking(Guid employee, DateTime start) => new
	{
		EmployeeKeycloakId = employee,
		ShiftTypeId = TestData.ThekeTypeId,
		Start = start
	};

	private Task<HttpResponseMessage> BookAsync(string roles, Guid caller, Guid employee)
		=> _factory.CreateClientWithRoles(roles, caller).PostAsJsonAsync(
			$"/containers/{TestData.HauptbarContainerId}/shifts", Booking(employee, TestData.Slot2Start), Json.Options);

	private async Task<int> CountShiftsOfAsync(Guid employee)
	{
		await using var scope = _factory.Services.CreateAsyncScope();
		var db = scope.ServiceProvider.GetRequiredService<ShiftPlannerContext>();
		return await db.Shifts.CountAsync(s => s.EmployeeKeycloakId == employee);
	}

	private async Task RemoveShiftsOfAsync(Guid employee)
	{
		await using var scope = _factory.Services.CreateAsyncScope();
		var db = scope.ServiceProvider.GetRequiredService<ShiftPlannerContext>();
		await db.Shifts.Where(s => s.EmployeeKeycloakId == employee).ExecuteDeleteAsync();
	}

	[Fact]
	public async Task Member_BookingForSomeoneElse_IsForbidden()
	{
		var response = await BookAsync(Member, Caller, SomeoneElse);
		response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
		(await CountShiftsOfAsync(SomeoneElse)).Should().Be(0);
	}

	[Fact]
	public async Task Member_BookingForThemself_IsCreated()
	{
		try
		{
			var response = await BookAsync(Member, Caller, Caller);
			response.StatusCode.Should().Be(HttpStatusCode.Created, await response.Content.ReadAsStringAsync());
			(await CountShiftsOfAsync(Caller)).Should().Be(1);
		}
		finally
		{
			await RemoveShiftsOfAsync(Caller);
		}
	}

	[Fact]
	public async Task Admin_BookingForSomeoneElse_IsCreated()
	{
		try
		{
			var response = await BookAsync("admin,editor,viewer", Caller, SomeoneElse);
			response.StatusCode.Should().Be(HttpStatusCode.Created, await response.Content.ReadAsStringAsync());
			(await CountShiftsOfAsync(SomeoneElse)).Should().Be(1);
		}
		finally
		{
			await RemoveShiftsOfAsync(SomeoneElse);
		}
	}

	[Fact]
	public async Task Member_TakingOverSomeoneElsesShift_IsForbidden()
	{
		var response = await _factory.CreateClientWithRoles(Member, Caller).PutAsJsonAsync(
			$"/shifts/{TestData.BookedShiftId}", Booking(Caller, TestData.Slot1Start), Json.Options);
		response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
		(await CountShiftsOfAsync(TestData.EmployeeId)).Should().Be(1);
		(await CountShiftsOfAsync(Caller)).Should().Be(0);
	}

	[Fact]
	public async Task Member_HandingTheirShiftToSomeoneElse_IsForbidden()
	{
		var response = await _factory.CreateClientWithRoles(Member, TestData.EmployeeId).PutAsJsonAsync(
			$"/shifts/{TestData.BookedShiftId}", Booking(SomeoneElse, TestData.Slot1Start), Json.Options);
		response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
		(await CountShiftsOfAsync(TestData.EmployeeId)).Should().Be(1);
	}

	[Fact]
	public async Task Member_UpdatingTheirOwnShift_StillWorks()
	{
		var response = await _factory.CreateClientWithRoles(Member, TestData.EmployeeId).PutAsJsonAsync(
			$"/shifts/{TestData.BookedShiftId}", Booking(TestData.EmployeeId, TestData.Slot1Start), Json.Options);
		response.IsSuccessStatusCode.Should().BeTrue(await response.Content.ReadAsStringAsync());
		(await CountShiftsOfAsync(TestData.EmployeeId)).Should().Be(1);
	}

	[Fact]
	public async Task Member_CalendarOfSomeoneElse_IsForbidden()
	{
		var response = await _factory.CreateClientWithRoles(Member, Caller)
			.GetAsync($"/employees/shifts-ics?SeasonId={TestData.CurrentSeasonId}&Id={TestData.EmployeeId}");
		response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
	}

	[Fact]
	public async Task Member_OwnCalendar_IsReturned()
	{
		var response = await _factory.CreateClientWithRoles(Member, TestData.EmployeeId)
			.GetAsync($"/employees/shifts-ics?SeasonId={TestData.CurrentSeasonId}");
		response.StatusCode.Should().Be(HttpStatusCode.OK);
		(await response.Content.ReadAsStringAsync()).Should().Contain("BEGIN:VCALENDAR");
	}

	[Fact]
	public async Task Admin_CalendarOfSomeoneElse_IsReturned()
	{
		var response = await _factory.CreateClientWithRoles("admin,editor,viewer", Caller)
			.GetAsync($"/employees/shifts-ics?SeasonId={TestData.CurrentSeasonId}&Id={TestData.EmployeeId}");
		response.StatusCode.Should().Be(HttpStatusCode.OK);
	}
}
