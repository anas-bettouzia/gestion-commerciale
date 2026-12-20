using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GestionCommerciale.Api.Controllers;

[ApiController]
[Route("api/clients")]
[Authorize]
public class ClientsController : ControllerBase
{
    private readonly IClientService _clientService;

    public ClientsController(IClientService clientService)
    {
        _clientService = clientService;
    }

    [HttpGet]
    public async Task<ActionResult<List<ClientDto>>> GetAll([FromQuery] string? search) =>
        Ok(await _clientService.GetAllAsync(search));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ClientDetailsDto>> GetById(int id) =>
        Ok(await _clientService.GetByIdAsync(id));

    [HttpPost]
    public async Task<ActionResult<ClientDto>> Create(ClientSaveDto dto)
    {
        var created = await _clientService.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ClientDto>> Update(int id, ClientSaveDto dto) =>
        Ok(await _clientService.UpdateAsync(id, dto));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await _clientService.DeleteAsync(id);
        return NoContent();
    }
}
