using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GestionCommerciale.Api.Controllers;

[ApiController]
[Route("api/taxes")]
[Authorize]
public class TaxesController : ControllerBase
{
    private readonly ITaxService _taxService;

    public TaxesController(ITaxService taxService)
    {
        _taxService = taxService;
    }

    [HttpGet]
    public async Task<ActionResult<List<TaxDto>>> GetAll() =>
        Ok(await _taxService.GetAllAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TaxDto>> GetById(int id) =>
        Ok(await _taxService.GetByIdAsync(id));

    [HttpPost]
    public async Task<ActionResult<TaxDto>> Create(TaxSaveDto dto)
    {
        var created = await _taxService.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TaxDto>> Update(int id, TaxSaveDto dto) =>
        Ok(await _taxService.UpdateAsync(id, dto));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await _taxService.DeleteAsync(id);
        return NoContent();
    }
}
