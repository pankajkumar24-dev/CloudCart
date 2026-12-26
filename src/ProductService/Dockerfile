
# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

WORKDIR /app

COPY src/ProductService/ProductService.csproj src/ProductService/

# Initial restore
RUN dotnet restore src/ProductService/ProductService.csproj

# Copy application source
COPY src/ProductService/ src/ProductService/

# Remove any copied Windows-generated build files
RUN rm -rf src/ProductService/obj src/ProductService/bin

# Restore again inside Linux after copying source
RUN dotnet restore src/ProductService/ProductService.csproj

# Publish
RUN dotnet publish src/ProductService/ProductService.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final

WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080

EXPOSE 8080

ENTRYPOINT ["dotnet", "ProductService.dll"]
