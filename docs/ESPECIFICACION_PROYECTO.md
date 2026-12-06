# Especificación del Proyecto --- Plataforma SIG Bolivia

> Documento de contexto, arquitectura y criterios técnicos del proyecto
> Plataforma SIG Bolivia. Mantener este archivo actualizado cuando cambien
> decisiones técnicas, fuentes de datos o funcionalidades.

## 1. Identidad del proyecto

**Nombre de trabajo:** Plataforma SIG Bolivia\
**Tema académico:** Implementación de un proyecto de Sistemas de
Información Geográfica (SIG).\
**Ámbito geográfico:** Todo el territorio del Estado Plurinacional de
Bolivia.\
**Usuarios principales:** Gestores de riesgo, agentes de emergencia,
autoridades y usuarios que necesiten consultar información territorial
para apoyar la priorización de intervenciones.

### Objetivo general

Construir una aplicación web SIG que permita visualizar y analizar, a
escala municipal, la relación entre la ocurrencia histórica de focos de
calor, la población, las características de las viviendas y otros
indicadores censales de vulnerabilidad, con el propósito de apoyar la
identificación y priorización de municipios que podrían requerir
atención.

La plataforma es una herramienta académica de apoyo a la decisión. No
debe presentarse como un sistema oficial de alerta temprana, una
predicción de incendios ni una evaluación oficial del riesgo.

## 2. Problema que aborda

La información sobre focos de calor, límites municipales, población y
condiciones de vivienda se encuentra en fuentes y formatos distintos. El
proyecto busca integrar y representar esa información en una plataforma
sencilla para que el usuario pueda:

-   Identificar municipios con mayor frecuencia o cantidad de focos de
    calor.
-   Consultar población y cantidad de viviendas por municipio.
-   Examinar indicadores de vulnerabilidad habitacional y pobreza
    disponibles.
-   Comparar municipios y visualizar patrones territoriales.
-   Consultar los criterios utilizados para construir un indicador de
    priorización.

La presencia de focos de calor no equivale necesariamente a un incendio
confirmado. La vulnerabilidad habitacional es un indicador indirecto y
no representa por sí sola la exposición o resistencia de una vivienda
frente al fuego.

## 3. Alcance funcional previsto

La primera versión debe priorizar una experiencia clara y funcional, sin
incorporar complejidad innecesaria.

### 3.1 Dashboard nacional

-   Mostrar un resumen de los indicadores disponibles.
-   Presentar estadísticas nacionales y municipales calculadas a partir
    de los datos procesados.
-   Mostrar municipios destacados según los criterios de priorización
    documentados.
-   Incluir fecha o periodo de referencia de cada conjunto de datos.

### 3.2 Mapa interactivo

-   Mostrar el territorio boliviano y sus límites municipales.
-   Permitir acercar, alejar y desplazarse por el mapa.
-   Permitir seleccionar un municipio.
-   Representar los municipios mediante simbología temática, por
    ejemplo, coropletas según un indicador.
-   Mostrar focos de calor como puntos o agrupaciones de puntos
    (clustering) según el nivel de zoom.
-   Incorporar controles para activar o desactivar capas.
-   Incluir leyenda, escala o referencias visuales cuando corresponda.
-   Mostrar una ficha del municipio seleccionado.

### 3.3 Ficha municipal

Mostrar, cuando los datos estén disponibles:

-   Departamento, provincia y municipio.
-   Población censal y año de referencia.
-   Total de viviendas.
-   Viviendas ocupadas con personas presentes, si corresponde.
-   Indicador y porcentaje de vulnerabilidad habitacional.
-   Indicador de pobreza por necesidades básicas insatisfechas (NBI), si
    está disponible.
-   Cantidad o frecuencia de focos de calor para el periodo analizado.
-   Indicador de priorización y explicación de su cálculo.
-   Fuente y periodo de cada dato.

No mostrar valores ficticios ni reemplazar datos faltantes por cero.
Diferenciar claramente `sin datos`, `cero` y `no aplicable`.

### 3.4 Estadísticas y comparación

-   Gráficos de focos de calor, población y vulnerabilidad.
-   Comparación entre municipios o departamentos.
-   Filtros por departamento, municipio y periodo, únicamente cuando los
    datos permitan esa selección.
-   Presentar unidades, años y fuentes en gráficos y tablas.

### 3.5 Priorización

El proyecto contempla un indicador académico de priorización que combine
información de actividad de fuego, población y vulnerabilidad.

No fijar todavía una fórmula definitiva ni pesos arbitrarios. Antes de
implementarla, documentar: 1. Variables disponibles y su significado. 2.
Periodo temporal de los datos. 3. Método de normalización. 4. Fórmula y
ponderaciones justificadas. 5. Tratamiento de datos faltantes. 6.
Limitaciones del indicador.

Una fórmula exploratoria como `frecuencia de fuego × población` puede
servir como punto de partida, pero no debe confundirse con una
evaluación completa del riesgo. Si se incorpora vulnerabilidad,
justificar cómo se combina y evitar mezclar escalas incompatibles.

## 4. Tecnologías acordadas

Utilizar las siguientes tecnologías salvo que exista una razón técnica
documentada para cambiar alguna:

  -----------------------------------------------------------------------
  Área                    Tecnología              Responsabilidad
  ----------------------- ----------------------- -----------------------
  Framework web           Next.js                 Aplicación, rutas y
                                                  estructura

  UI                      React                   Componentes e
                                                  interacción

  Lenguaje                TypeScript              Tipado y lógica

  Estilos                 Tailwind CSS            Diseño adaptable

  Cartografía             MapLibre GL JS          Mapa y capas
                                                  interactivas

  Gráficos                Recharts                Visualización
                                                  estadística

  Iconos                  Lucide React            Iconografía

  Validación              Zod                     Validación de datos

  Datos iniciales         GeoJSON, JSON y CSV     Datos procesados y
                                                  publicados

  Procesamiento CSV       PapaParse, si se        Lectura de CSV
                          necesita                

  Operaciones             Turf.js, si se necesita Operaciones en
  geoespaciales sencillas                         JavaScript

  Control de versiones    Git y GitHub            Colaboración e
                                                  historial

  Despliegue              Vercel                  Publicación web
  -----------------------------------------------------------------------

### Base de datos

PostgreSQL + PostGIS queda como opción para una fase posterior. No es
obligatorio para la primera versión si los datos se procesan previamente
y se publican como archivos estáticos optimizados.

No instalar ni configurar una base de datos hasta que exista una
necesidad funcional concreta, por ejemplo, consultas espaciales
dinámicas, edición de datos, autenticación o concurrencia significativa.

## 5. Decisión sobre Docker y despliegue

-   **No utilizar Docker inicialmente.**
-   Desarrollar localmente con Node.js y el gestor de paquetes elegido.
-   Mantener el proyecto compatible con el despliegue nativo de Next.js
    en Vercel.
-   Conectar el repositorio GitHub a Vercel para despliegues
    automáticos.
-   Considerar Docker solo si aparece un backend independiente,
    servicios propios, PostGIS autogestionado o un requisito de
    infraestructura institucional.

No añadir Docker, Kubernetes ni servicios de infraestructura por moda o
anticipación.

## 6. Arquitectura conceptual

La arquitectura inicial separa el análisis SIG de la presentación web:

1.  **Fuentes:** cartografía municipal, focos de calor y datos censales.
2.  **Preparación y análisis:** ArcMap y herramientas SIG para limpiar,
    relacionar, resumir y calcular indicadores.
3.  **Exportación:** GeoJSON para geometrías, JSON/CSV para atributos y
    estadísticas.
4.  **Aplicación:** Next.js consume y presenta los datos procesados.
5.  **Publicación:** Vercel aloja la aplicación y los recursos estáticos
    compatibles.

La página web no debe depender de que ArcMap esté abierto ni intentar
ejecutar ArcMap en el servidor. Los resultados del análisis deben
exportarse en formatos utilizables por la aplicación.

## 7. Fuentes y datos del proyecto

Las fuentes previstas o indicadas para el proyecto son:

-   **Focos de calor:** datos proporcionados por el ingeniero,
    incluyendo un GeoJSON de focos para un periodo de 2020.
-   **Límites municipales:** archivos Shapefile de municipios
    proporcionados por el ingeniero.
-   **Censo 2024 / INE:** archivos Excel descargados de los tabulados
    censales, incluyendo población, vivienda y hogar, y pobreza.
-   **MapBiomas Bolivia:** fuente prevista para frecuencia y área
    quemada. Su descarga presentó un error `AccessDenied`; no asumir que
    el archivo está disponible ni inventar datos. Puede quedar fuera de
    la primera versión si no se consigue una descarga válida.

### Datos que se han mencionado como preparados para el piloto

En el trabajo previo se describió una preparación que contempla: - Capa
de municipios en Shapefile. - Focos de calor convertidos desde GeoJSON a
Shapefile. - Una versión de focos NPP-375 para una prueba controlada y
otra versión con todos los registros. - Tabla censal integrada con
campos de código geográfico, departamento, provincia, municipio,
población, viviendas, porcentaje de viviendas de calidad baja y
pobreza/NBI. - Tabla de correspondencia para auditar la relación entre
nombres y códigos municipales.

**Importante:** el agente debe verificar los archivos reales del
repositorio antes de utilizarlos. No asumir que los archivos mencionados
están presentes, que las cifras de registros son definitivas o que la
integración está validada. Confirmar nombres, estructura, sistema de
coordenadas, periodo, campos, tipos y calidad de los datos.

### Reglas de datos

-   Conservar siempre los archivos originales sin modificarlos.
-   Trabajar con copias preparadas para la aplicación.
-   Mantener los códigos geográficos como identificadores de unión
    cuando sean confiables.
-   No unir municipios únicamente por nombres si existe un código
    geográfico válido.
-   Documentar las excepciones de correspondencia municipal.
-   Verificar el sistema de referencia espacial (CRS) antes de
    transformar o publicar geometrías.
-   No asumir que todos los Shapefiles están en WGS84.
-   Para MapLibre, utilizar coordenadas compatibles con el formato
    esperado por GeoJSON (longitud, latitud; normalmente WGS84 /
    EPSG:4326).
-   Evitar publicar Shapefiles directamente en el navegador;
    convertirlos previamente a un formato web adecuado.
-   No cargar cientos de miles de puntos sin optimización. Evaluar
    clustering, filtros, agregación, simplificación o teselas
    vectoriales/PMTiles.
-   No incluir datos personales ni información censal identificable.
    Trabajar con datos agregados por municipio.
-   Mantener metadatos de fuente, fecha, periodo, unidad y método de
    procesamiento.

## 8. Diseño y experiencia de usuario

La interfaz debe tener apariencia de una plataforma geoespacial
profesional, clara y sobria.

Principios: - Diseño responsive para escritorio y dispositivos
móviles. - Priorizar la legibilidad del mapa y de los indicadores. -
Jerarquía visual clara entre mapa, filtros, indicadores y paneles. -
Leyendas comprensibles y unidades visibles. - Colores consistentes y
accesibles; no depender únicamente del color para comunicar niveles. -
Estados de carga, error, ausencia de datos y resultados vacíos. -
Controles de mapa accesibles y con etiquetas. - Evitar animaciones o
efectos que perjudiquen el rendimiento. - No saturar el mapa con todas
las capas activadas por defecto.

La interfaz puede usar un estilo de dashboard geoespacial moderno. No
copiar marcas ni diseños propietarios.

## 9. Estructura de código recomendada

Mantener una estructura modular. Ajustarla a la versión de Next.js y al
App Router utilizado:

``` text
src/
  app/
    layout.tsx
    page.tsx
    mapa/
      page.tsx
    municipios/
      page.tsx
      [id]/
        page.tsx
  components/
    layout/
    dashboard/
    map/
    charts/
    municipalities/
    ui/
  features/
    map/
    municipalities/
    indicators/
    prioritization/
  lib/
    data/
    geo/
    validation/
    utils/
  types/
    geo.ts
    municipality.ts
    indicators.ts
public/
  data/
    municipalities/
    hotspots/
    statistics/
```

Reglas: - Mantener componentes pequeños y reutilizables. - Separar
presentación, acceso a datos y cálculos. - Evitar componentes gigantes
que contengan toda la aplicación. - Definir tipos TypeScript para
municipios, focos, indicadores y respuestas. - Validar datos externos
con Zod cuando sea apropiado. - Centralizar rutas y nombres de archivos
de datos. - Evitar duplicar fórmulas o lógica de negocio. - Usar carga
dinámica o componentes cliente para bibliotecas de mapas si lo requiere
Next.js. - No exponer secretos ni claves privadas en variables
`NEXT_PUBLIC_*`. - No crear endpoints o servicios que no sean
necesarios.

## 10. Rendimiento cartográfico

La capa de focos de calor puede ser el conjunto más pesado.

El agente debe: - Medir el tamaño real de los archivos. - Evitar
descargar datos innecesarios. - Utilizar clustering para puntos cuando
corresponda. - Evaluar filtros por periodo o región. - Considerar
archivos separados por periodo o departamento. - Simplificar geometrías
municipales sin alterar indebidamente sus límites. - Considerar PMTiles
o teselas vectoriales si GeoJSON resulta demasiado pesado. - Evitar
recalcular estadísticas costosas en cada renderizado. - Mostrar estados
de carga y errores de lectura.

No implementar optimizaciones complejas antes de medir. Primero
construir una versión funcional con una muestra representativa y luego
medir.

## 11. Seguridad y calidad

-   No subir credenciales, tokens ni archivos `.env` al repositorio.
-   Validar entradas del usuario.
-   No confiar en datos externos sin validarlos.
-   Evitar HTML inseguro y consultas construidas con entradas sin
    validar.
-   No registrar datos sensibles.
-   Mantener dependencias razonablemente actualizadas.
-   Corregir errores de TypeScript y lint antes de cerrar una tarea.
-   Probar las funciones de cálculo con casos conocidos.
-   Documentar cualquier limitación o supuesto.

## 12. Forma de trabajo del agente

Antes de modificar código: 1. Revisar la estructura existente del
repositorio. 2. Leer este archivo y respetar las decisiones
establecidas. 3. Identificar qué archivos y funcionalidades están
involucrados. 4. Explicar brevemente el plan si la tarea afecta varias
partes.

Al implementar: 1. Hacer cambios pequeños y coherentes. 2. No reescribir
archivos no relacionados. 3. Reutilizar componentes y utilidades
existentes. 4. No instalar dependencias sin explicar por qué son
necesarias. 5. No inventar datos, fuentes, resultados ni funcionalidades
terminadas. 6. No reemplazar archivos originales de datos. 7. Mantener
la aplicación ejecutable después de cada etapa.

Al finalizar una tarea: 1. Resumir qué se modificó. 2. Enumerar archivos
nuevos o modificados. 3. Indicar comandos ejecutados y comprobaciones
realizadas. 4. Informar errores pendientes o limitaciones. 5. Indicar el
siguiente paso lógico.

Si falta información, preguntar o dejar explícito el supuesto. No
ocultar incertidumbre.

## 13. Etapas de desarrollo

### Fase 1 --- Preparación del entorno

-   Instalar Node.js LTS, Git y editor.
-   Crear repositorio Git.
-   Inicializar Next.js con TypeScript, Tailwind CSS y App Router.
-   Configurar lint y formato.
-   Ejecutar la aplicación localmente.

### Fase 2 --- Estructura visual

-   Crear layout general.
-   Implementar navegación.
-   Crear dashboard inicial con datos de prueba claramente
    identificados.
-   Establecer componentes reutilizables.

### Fase 3 --- Preparación de datos web

-   Inspeccionar los datos preparados.
-   Verificar geometrías, CRS, atributos y códigos.
-   Exportar municipios a GeoJSON optimizado.
-   Preparar focos de calor en formato adecuado.
-   Generar estadísticas municipales.
-   Validar consistencia entre geometrías y tablas.

### Fase 4 --- Mapa interactivo

-   Integrar MapLibre.
-   Visualizar límites municipales.
-   Agregar selección municipal.
-   Agregar focos de calor con clustering.
-   Implementar leyendas y controles de capas.

### Fase 5 --- Indicadores y análisis

-   Mostrar ficha municipal.
-   Agregar gráficos.
-   Implementar filtros.
-   Definir, documentar y probar el indicador de priorización.

### Fase 6 --- Validación

-   Comparar resultados web con resultados de ArcMap.
-   Comprobar municipios, conteos y estadísticas.
-   Evaluar tiempos de carga y respuesta.
-   Revisar experiencia en escritorio y móvil.
-   Documentar limitaciones.

### Fase 7 --- Publicación

-   Subir código a GitHub.
-   Configurar proyecto en Vercel.
-   Configurar variables de entorno si fueran necesarias.
-   Probar el despliegue.
-   Verificar que los archivos geográficos se carguen correctamente.

## 14. Criterios de aceptación de la primera versión

La primera versión se considerará funcional cuando:

-   La aplicación pueda ejecutarse localmente.
-   Se visualice el mapa de Bolivia.
-   Se visualicen los límites municipales.
-   Se puedan seleccionar municipios.
-   La ficha muestre los indicadores disponibles y sus fuentes.
-   Los focos de calor puedan visualizarse sin bloquear el navegador.
-   Existan leyendas y controles básicos.
-   Los datos faltantes se identifiquen correctamente.
-   La fórmula del indicador esté documentada y sea reproducible, si ya
    fue aprobada.
-   La aplicación pueda desplegarse en Vercel.

## 15. Restricciones que el agente debe respetar

1.  No cambiar el stack acordado sin justificarlo y solicitar
    aprobación.
2.  No introducir Docker en la primera etapa.
3.  No exigir PostgreSQL/PostGIS para la primera versión.
4.  No hacer que la aplicación dependa de ArcMap en tiempo de ejecución.
5.  No inventar descargas de MapBiomas ni asumir que su acceso está
    resuelto.
6.  No presentar focos de calor como incendios confirmados.
7.  No llamar "riesgo oficial" al índice académico de priorización.
8.  No inventar datos censales ni completar faltantes con valores
    ficticios.
9.  No publicar datos personales.
10. No optimizar prematuramente ni añadir servicios innecesarios.

## 16. Primera tarea para el agente

Cuando se inicie el trabajo, la primera tarea es preparar el entorno y
crear el esqueleto de la aplicación, no implementar todavía todos los
análisis SIG.

El agente debe: 1. Comprobar Node.js y Git. 2. Verificar si el
directorio ya contiene un proyecto. 3. Si no existe, crear un proyecto
Next.js con TypeScript, Tailwind CSS y App Router. 4. Preparar una
estructura modular inicial. 5. Instalar únicamente las dependencias
necesarias para la primera etapa. 6. Crear una página inicial de la
Plataforma SIG Bolivia con navegación y diseño base. 7. Confirmar que el
proyecto ejecuta correctamente en local. 8. Dejar documentados los
comandos para instalar, ejecutar, comprobar y construir el proyecto.

**No implementar datos geográficos ficticios como si fueran reales.** Si
se necesita contenido provisional para diseñar la interfaz, etiquetarlo
claramente como demostración y sustituirlo antes de la entrega.
