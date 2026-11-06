# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Personal interno de Nicolás y Valero que usa el panel en escritorio, con roles `admin`, `commercial`, `coordinator` y `read_only`: gestionan presupuestos, clientes, productos e incidencias. Audiencia secundaria: clientes anónimos (hostelería) que abren el flujo público `/claims` desde el QR de un albarán para registrar una reclamación.

## Product Purpose

Panel de gestión de una empresa de distribución de productos, principalmente de alimentación para hostelería. Cubre presupuestos comerciales (catálogo por familias, descuentos, precio mínimo, exportación a PDF/email), reclamaciones públicas y su gestión interna como incidencias, clientes, mapas y gestión comercial. El éxito es que el equipo complete estas tareas con rapidez y sin errores, y que el cliente pueda reclamar sin fricción ni cuenta.

## Positioning

Distribuidor de hostelería y alimentación con operativa integrada en un único panel: una reclamación por albarán genera una incidencia por producto con trazabilidad y comentarios internos, y los presupuestos aplican reglas de negocio acordadas (descuentos, precio mínimo, sin stock).

## Operating Context

- Albaranes identificados por serie + número, con QR que abre el flujo público de reclamaciones.
- Backend REST propio; mientras un endpoint no existe se usan mocks conmutables por flag (`useClaimMocks`, `useBudgetMocks`).
- Arquitectura modular DDD (domain/infra/ui) en Nuxt 4 + Nuxt UI + Tailwind; ver `AGENTS.md`.
- Cada funcionalidad nace de una spec numerada en `specs/` y se documenta en `docs/*-flujo-funcional.md`, que contiene las reglas de negocio acordadas.

## Capabilities and Constraints

- Protección de rutas por rol (`allowedRoles`); el menú lateral debe ser coherente con ella.
- Solo admin cambia estado de incidencias y escribe comentarios internos; commercial las consulta en lectura.
- Todos los textos de UI van en archivos `ui/[nombre].es.ts`, nunca literales en componentes.
- Idioma: solo español.

## Brand Commitments

Logos existentes en `public/company-logo.png` y `public/company-logo-negative.png`. No hay otras decisiones de marca confirmadas.

## Evidence on Hand

Documentación funcional y de endpoints en `docs/` (reclamaciones, incidencias, presupuestos) y specs 01–14 en `specs/`. No hay testimonios, métricas ni casos de cliente; no inventarlos.

## Product Principles

- Claridad operativa sobre expresividad: el equipo repite tareas a diario, la velocidad de lectura y la coherencia mandan.
- Las reglas de negocio acordadas en los docs funcionales son la fuente de verdad; la UI no las reinterpreta.
- El flujo público debe funcionar para un cliente anónimo, sin sesión ni formación previa.
- Los permisos por rol son visibles y coherentes: nadie ve controles que no puede usar.

## Accessibility & Inclusion

Sin estándar formal declarado. Interfaz solo en español.
