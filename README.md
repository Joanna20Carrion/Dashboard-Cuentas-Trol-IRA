# Dashboard: cuentas trol de la Internet Research Agency (2015-2017)

Dashboard interactivo con vistas enlazadas sobre 1.955.977 tuits en inglés de 1.148 cuentas trol
rusas. Proyecto final del curso Visualización de Datos, Maestría en Ciencia de Datos (UNSA).

**Autoras:** Joanna Alexandra Carrión Pérez y Aireen Rosas Sánchez

## Ver el dashboard

Abrir `index.html` (en GitHub Pages: `https://<usuario>.github.io/<repositorio>/`).
También funciona con doble clic en el archivo, sin instalar nada.

## Vistas

1. Red de menciones y retuits (Louvain, PageRank, ForceAtlas2)
2. Términos distintivos (TF-IDF)
3. Volumen semanal por categoría
4. Estrategia de cada categoría (% de retuits y tono VADER)
5. Río temático (tópicos LDA)
6. Mapa de tuits (TF-IDF → TruncatedSVD → UMAP)
7. Tabla de tuits

Interacciones: clic, lazo y rectángulo; todas las vistas se filtran entre sí.

## Cómo está hecho

Esta es la versión web estática del dashboard original en Dash. Los datos se procesaron en Python
(pandas, NLTK, scikit-learn, networkx, umap-learn) y se guardaron en `datos/`; los filtros se calculan
en el navegador con JavaScript y Plotly. Los conteos usan todos los tuits; el texto (búsqueda, Vista 2
para selecciones libres y Vista 7) usa una muestra de 50.000 tuits.

`construir_datos.py` regenera la carpeta `datos/` a partir de los resultados de `procesamiento.py`.

## Datos

Russian Troll Tweets, de Darren Linvill y Patrick Warren (Clemson University), publicados por
FiveThirtyEight: https://github.com/fivethirtyeight/russian-troll-tweets
