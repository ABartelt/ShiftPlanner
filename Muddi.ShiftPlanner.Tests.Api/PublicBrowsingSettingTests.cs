using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Muddi.ShiftPlanner.Server.Api.Services;
using Muddi.ShiftPlanner.Server.Database.Contexts;
using Muddi.ShiftPlanner.Shared.Contracts.v1.Responses;
using Xunit;

namespace Muddi.ShiftPlanner.Tests.Api;

/// <summary>How the public-browsing switch is stored: on by default, and never changed by a client that omits it.</summary>
[Collection(ApiCollection.Name)]
public sealed class PublicBrowsingSettingTests
{
	private readonly ApiFactory _factory;

	public PublicBrowsingSettingTests(ApiFactory factory)
	{
		_factory = factory;
	}

	private async Task<bool> IsPublicAsync()
		=> (await _factory.CreateAnonymousClient().GetAsync<GetPublicInfoResponse>("/public/info"))!
			.PublicBrowsingEnabled;

	[Theory]
	[InlineData(true)]
	[InlineData(false)]
	public async Task SavingSettingsWithoutTheFlag_KeepsTheStoredValue(bool stored)
	{
		await _factory.SetPublicBrowsingAsync(stored);
		try
		{
			var response = await _factory.CreateClientWithRoles("super-admin")
				.PutAsJsonAsync("/settings", new { Title = "Ohne Schalter" }, Json.Options);
			response.IsSuccessStatusCode.Should().BeTrue(await response.Content.ReadAsStringAsync());
			(await IsPublicAsync()).Should().Be(stored);
		}
		finally
		{
			await _factory.SetPublicBrowsingAsync(true);
		}
	}

	[Theory]
	[InlineData(true)]
	[InlineData(false)]
	public async Task SavingSettingsWithTheFlag_StoresIt(bool wanted)
	{
		await _factory.SetPublicBrowsingAsync(!wanted);
		try
		{
			var response = await _factory.CreateClientWithRoles("super-admin").PutAsJsonAsync("/settings",
				new { Title = "Mit Schalter", PublicBrowsingEnabled = wanted }, Json.Options);
			response.IsSuccessStatusCode.Should().BeTrue(await response.Content.ReadAsStringAsync());
			(await IsPublicAsync()).Should().Be(wanted);
		}
		finally
		{
			await _factory.SetPublicBrowsingAsync(true);
		}
	}

	[Fact]
	public async Task WithoutStoredSettings_PublicBrowsingIsOn()
	{
		await using (var scope = _factory.Services.CreateAsyncScope())
		{
			await scope.ServiceProvider.GetRequiredService<ShiftPlannerContext>().AppSettings.ExecuteDeleteAsync();
			scope.ServiceProvider.GetRequiredService<IAppSettingsProvider>().Invalidate();
		}

		try
		{
			(await IsPublicAsync()).Should().BeTrue();
		}
		finally
		{
			await _factory.SetPublicBrowsingAsync(true);
		}
	}
}
