
# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

WORKDIR /app

COPY src/PaymentService/PaymentService.csproj src/PaymentService/

RUN dotnet restore src/PaymentService/PaymentService.csproj

COPY src/PaymentService/ src/PaymentService/

RUN rm -rf src/PaymentService/obj src/PaymentService/bin

RUN dotnet restore src/PaymentService/PaymentService.csproj

RUN dotnet publish src/PaymentService/PaymentService.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final

WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080

EXPOSE 8080

ENTRYPOINT ["dotnet", "PaymentService.dll"]
