using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GestionCommerciale.Api.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet]
    public async Task<ActionResult<List<OrderSummaryDto>>> GetAll([FromQuery] OrderStatus? status) =>
        Ok(await _orderService.GetAllAsync(status));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDetailsDto>> GetById(int id) =>
        Ok(await _orderService.GetByIdAsync(id));

    [HttpPost]
    public async Task<ActionResult<OrderDetailsDto>> Create(OrderSaveDto dto)
    {
        var created = await _orderService.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<OrderDetailsDto>> Update(int id, OrderSaveDto dto) =>
        Ok(await _orderService.UpdateAsync(id, dto));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await _orderService.DeleteAsync(id);
        return NoContent();
    }

    [HttpPost("{id:int}/validate")]
    public async Task<ActionResult<OrderDetailsDto>> Validate(int id) =>
        Ok(await _orderService.ValidateAsync(id));

    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<OrderDetailsDto>> Cancel(int id) =>
        Ok(await _orderService.CancelAsync(id));
}
