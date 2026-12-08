using System.Diagnostics.CodeAnalysis;
using FastEndpoints;
using FluentValidation.Results;
using Microsoft.EntityFrameworkCore;
using Muddi.ShiftPlanner.Server.Api.Extensions;
using Muddi.ShiftPlanner.Server.Api.Services;
using Muddi.ShiftPlanner.Server.Database.Contexts;
using Muddi.ShiftPlanner.Server.Database.Entities;
using Muddi.ShiftPlanner.Shared;
using Muddi.ShiftPlanner.Shared.Contracts.v1;

namespace Muddi.ShiftPlanner.Server.Api.Endpoints.Containers.Shifts;

public class AddShiftEndpoint : CrudEndpoint<CreateShiftRequest, DefaultCreateResponse>
{
	public AddShiftEndpoint(ShiftPlannerContext database) : base(database)
	{
	}

	protected override void CrudConfigure()
	{
		Roles(ApiRoles.Editor);
		Post("/containers/{Id:guid}/shifts");
	}

	public override async Task HandleAsync(CreateShiftRequest req, CancellationToken ct)
	{
		var container = await Database.Containers
			.Include(c => c.Shifts)
			.Include(c => c.Location)
			.Include(c => c.Framework)
			.ThenInclude(f => f.ShiftTypeCounts)
			.ThenInclude(stc => stc.ShiftType)
			.AsSingleQuery()
			.FirstOrDefaultAsync(t => t.Id == req.Id && req.Start >= t.Start && req.Start < t.End,
				cancellationToken: ct);


		if (container is null)
		{
			await Send.NotFoundAsync("Container", ct);
			return;
		}

		// Members book for themselves; only admins assign shifts to other people
		if (!User.IsInRole(ApiRoles.Admin) && req.EmployeeKeycloakId != User.GetKeycloakId())
		{
			await Send.ForbiddenAsync("You can only book shifts for yourself.", ct);
			return;
		}

		var failure = await Database.PreAddShiftSanityCheck(container, req, User);

		if (await SendErrorIfValidationFailure(failure))
			return;

		// Only admins are allowed to block shifts
		if (!User.IsInRole(ApiRoles.Admin) && !string.IsNullOrEmpty(req.BlockReason))
		{
			await Send.ForbiddenAsync("Only administrators can block shifts.", ct);
			return;
		}

		if (User.IsInRole(ApiRoles.Admin) && req.BlockReason?.Length > 50)
		{
			await Send.BadRequestAsync("Block reason cannot exceed 50 characters.", ct);
			return;
		}

		var shift = Database.AddShiftToContainer(req, container);

		await Database.SaveChangesAsync(ct);
		await Send.CreatedAtAsync<Endpoints.Shifts.GetEndpoint>(new { shift.Id }, new() { Id = shift.Id },
			cancellation: ct);
	}
}