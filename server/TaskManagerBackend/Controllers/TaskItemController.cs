using Asp.Versioning;
﻿using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskManagerBackend.Application.Tasks.Commands;
using TaskManagerBackend.Application.Tasks.Queries;
using TaskManagerBackend.DTOs.SearchFilters;
using TaskManagerBackend.DTOs.Status;
using TaskManagerBackend.DTOs.Task;
using TaskManagerBackend.Helpers;

namespace TaskManagerBackend.Controllers
{
    [Route("api/v{version:apiVersion}/[controller]")]
    [ApiVersion("1.0")]
    [ApiController]
    [Authorize]
    public class TaskItemController : ControllerBase
    {
        private readonly IMediator _mediator;

        public TaskItemController(IMediator mediator)
        {
            _mediator = mediator;
        }

        [HttpGet]
        [Route("~/api/[controller]")]
        public async Task<IActionResult> GetAllTasks([FromQuery] TaskQueryParameters filters)
        {
            var tasks = await _mediator.Send(new GetAllTasksQuery(filters));
            return Ok(ApiResponse.SuccessResponse(tasks));
        }

        [HttpGet("{id}")]
        [Route("~/api/[controller]/{id:int}")]
        public async Task<IActionResult> GetTaskById(int id)
        {
            var task = await _mediator.Send(new GetTaskByIdQuery(id));
            return Ok(ApiResponse.SuccessResponse(task));
        }

        [HttpPost]
        [Route("~/api/[controller]")]
        public async Task<IActionResult> CreateTask([FromBody] AddTaskRequestDto dto)
        {
            var createdTask = await _mediator.Send(new CreateTaskCommand(dto));

            return CreatedAtAction(nameof(GetTaskById),
                new { id = createdTask.Id },
                ApiResponse.SuccessResponse(createdTask, "Task created successfully"));
        }

        [HttpPut("{id}")]
        [Route("~/api/[controller]/{id:int}")]
        public async Task<IActionResult> UpdateTask([FromRoute] int id, [FromBody] UpdateTaskRequestDto dto)
        {
            var updatedTask = await _mediator.Send(new UpdateTaskCommand(id, dto));
            return Ok(ApiResponse.SuccessResponse(updatedTask, "Task updated successfully"));
        }


        [Authorize]
        [HttpDelete("{id}")]
        [Route("~/api/[controller]/{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _mediator.Send(new DeleteTaskCommand(id));
            return NoContent();
        }

        [Authorize(Roles = "Admin")]
        [HttpPatch("{id}/status")]
        [Route("~/api/[controller]/{id:int}/status")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] StatusUpdateDto dto)
        {
            await _mediator.Send(new UpdateTaskStatusCommand(id, dto));
            return Ok();
        }
    }
}
