FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY global.json ./
COPY KeyTickets.Api/KeyTickets.Api.csproj KeyTickets.Api/
COPY AppService/AppService.csproj AppService/
COPY CrossCutting/CrossCutting.csproj CrossCutting/
COPY Data/Data.csproj Data/
COPY Domain/Domain.csproj Domain/
COPY Repository/Repository.csproj Repository/
RUN dotnet restore KeyTickets.Api/KeyTickets.Api.csproj
COPY . .
RUN dotnet publish KeyTickets.Api/KeyTickets.Api.csproj -c Release -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0-alpine AS final
WORKDIR /app
RUN apk add --no-cache curl icu-libs && mkdir -p /app/uploads && chown $APP_UID:$APP_UID /app/uploads
ENV DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false ASPNETCORE_HTTP_PORTS=8080 ASPNETCORE_ENVIRONMENT=Production Storage__BasePath=/app/uploads
COPY --from=build /app/publish .
USER $APP_UID
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 CMD curl -fsS http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["dotnet", "KeyTickets.Api.dll"]
