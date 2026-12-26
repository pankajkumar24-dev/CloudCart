
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderService.Data;
using OrderService.Models;
using System.Net.Http.Json;

namespace OrderService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly OrderDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;

    public OrdersController(
        OrderDbContext context,
        IHttpClientFactory httpClientFactory)
    {
        _context = context;
        _httpClientFactory = httpClientFactory;
    }

    // GET: api/orders
    [HttpGet]
    public async Task<IActionResult> GetOrders()
    {
        var orders = await _context.Orders
            .AsNoTracking()
            .OrderByDescending(o => o.Id)
            .ToListAsync();

        return Ok(orders);
    }

    // GET: api/orders/103
    [HttpGet("{id}")]
    public async Task<IActionResult> GetOrder(int id)
    {
        var order = await _context.Orders
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null)
        {
            return NotFound("Order not found");
        }

        return Ok(order);
    }

    // POST: api/orders
    [HttpPost]
    public async Task<IActionResult> CreateOrder(
        [FromBody] CreateOrderRequest request)
    {
        if (request.CustomerId <= 0 ||
            request.ProductId <= 0 ||
            request.Quantity <= 0)
        {
            return BadRequest("Invalid order details");
        }

        try
        {
            // Step 1: Validate product
            var productClient =
                _httpClientFactory.CreateClient("ProductService");

            var response = await productClient.GetAsync(
                $"api/products/{request.ProductId}");

            if (response.StatusCode ==
                System.Net.HttpStatusCode.NotFound)
            {
                return BadRequest("Product does not exist");
            }

            if (!response.IsSuccessStatusCode)
            {
                return StatusCode(503,
                    "Unable to validate product availability");
            }

            var product = await response.Content
                .ReadFromJsonAsync<ProductResponse>();

            if (product == null)
            {
                return StatusCode(503,
                    "Invalid product response");
            }

            if (product.Quantity < request.Quantity)
            {
                return BadRequest("Insufficient product stock");
            }

            // Step 2: Create order
            var order = new Order
            {
                CustomerId = request.CustomerId,
                ProductId = request.ProductId,
                Quantity = request.Quantity,
                TotalAmount = product.Price * request.Quantity,
                Status = "Pending"
            };

            // Step 3: Call PaymentService
            var paymentClient =
                _httpClientFactory.CreateClient("PaymentService");

            var paymentRequest = new
            {
                OrderId = 0,
                Amount = order.TotalAmount
            };

            // Save order first to generate its database ID
            _context.Orders.Add(order);
            await _context.SaveChangesAsync();

            // Send actual generated OrderId to PaymentService
            paymentRequest = new
            {
                OrderId = order.Id,
                Amount = order.TotalAmount
            };

            var paymentResponse =
                await paymentClient.PostAsJsonAsync(
                    "api/payments",
                    paymentRequest);

            if (!paymentResponse.IsSuccessStatusCode)
            {
                order.Status = "PaymentFailed";
                await _context.SaveChangesAsync();

                return StatusCode(502,
                    "Payment processing failed. Order saved with PaymentFailed status.");
            }

            var payment = await paymentResponse.Content
                .ReadFromJsonAsync<PaymentResponse>();

            if (payment == null || payment.Status != "Success")
            {
                order.Status = "PaymentFailed";
                await _context.SaveChangesAsync();

                return StatusCode(502,
                    "Payment was not successful");
            }

            // Step 4: Update order status
            order.Status = payment.Status;
// Deduct product stock after successful payment
var stockResponse = await productClient.PutAsJsonAsync(
    $"api/products/{request.ProductId}/deduct-stock",
    new
    {
        Quantity = request.Quantity
    });

if (!stockResponse.IsSuccessStatusCode)
{
    order.Status = "StockUpdateFailed";
    await _context.SaveChangesAsync();

    return StatusCode(502,
        "Payment succeeded but stock deduction failed. Manual reconciliation required.");
}


            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetOrder),
                new { id = order.Id },
                order);
        }
        catch (HttpRequestException)
        {
            return StatusCode(503,
                "ProductService or PaymentService is unavailable");
        }
    }
}

public class ProductResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int Quantity { get; set; }
}

public class PaymentResponse
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public decimal Amount { get; set; }
    public string Status { get; set; } = string.Empty;
}
