using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls("https://localhost:7041");

builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy =>
        policy.WithOrigins("http://localhost:4200")
              .AllowCredentials()
              .AllowAnyHeader()
              .AllowAnyMethod()));

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "Semana6.Sesion";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.None;
        options.ExpireTimeSpan = TimeSpan.FromMinutes(20);
        options.SlidingExpiration = false;
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = 401;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = 403;
            return Task.CompletedTask;
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.Name = "Semana6.Csrf";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.None;
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("login", rule =>
    {
        rule.PermitLimit = 5;
        rule.Window = TimeSpan.FromMinutes(1);
        rule.QueueLimit = 0;
    });
});

builder.Services.AddSingleton<LoginService>();

var app = builder.Build();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/auth/csrf", (HttpContext context, IAntiforgery antiforgery) =>
{
    var tokens = antiforgery.GetAndStoreTokens(context);
    return Results.Ok(new { token = tokens.RequestToken });
});

app.MapPost("/api/auth/login", async (HttpContext context, IAntiforgery antiforgery,
    LoginRequest datos, LoginService servicio) =>
{
    if (!await antiforgery.IsRequestValidAsync(context))
        return Results.BadRequest(new { mensaje = "Solicitud no válida" });

    if (!servicio.Validar(datos.Usuario, datos.Clave))
        return Results.Unauthorized();

    var identidad = new ClaimsIdentity(
        new[] { new Claim(ClaimTypes.Name, datos.Usuario) },
        CookieAuthenticationDefaults.AuthenticationScheme);

    await context.SignInAsync(
        CookieAuthenticationDefaults.AuthenticationScheme,
        new ClaimsPrincipal(identidad),
        new AuthenticationProperties
        {
            IsPersistent = false,
            AllowRefresh = false,
            ExpiresUtc = DateTimeOffset.UtcNow.AddMinutes(20)
        });

    return Results.Ok(new { nombre = datos.Usuario });
}).RequireRateLimiting("login");

app.MapGet("/api/auth/session", (ClaimsPrincipal usuario) =>
    Results.Ok(new { nombre = usuario.Identity?.Name }))
    .RequireAuthorization();

app.MapPost("/api/auth/logout", async (HttpContext context, IAntiforgery antiforgery) =>
{
    if (!await antiforgery.IsRequestValidAsync(context))
        return Results.BadRequest(new { mensaje = "Solicitud no válida" });

    await context.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    return Results.Ok(new { mensaje = "Sesión cerrada" });
}).RequireAuthorization();

app.Run();

record LoginRequest(string Usuario, string Clave);

class LoginService(IConfiguration config)
{
    public bool Validar(string usuario, string clave)
    {
        var nombre = config["LOGIN_USER"];
        var contraseña = config["LOGIN_PASSWORD"];

        if (string.IsNullOrWhiteSpace(nombre) || string.IsNullOrWhiteSpace(contraseña))
            return false;

        var hashIngresado = SHA256.HashData(Encoding.UTF8.GetBytes(clave ?? ""));
        var hashEsperado = SHA256.HashData(Encoding.UTF8.GetBytes(contraseña));

        return string.Equals(usuario, nombre, StringComparison.Ordinal) &&
               CryptographicOperations.FixedTimeEquals(hashIngresado, hashEsperado);
    }
}
