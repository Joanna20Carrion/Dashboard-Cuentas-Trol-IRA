# 🕵️ Dashboard de Cuentas Trol de la Internet Research Agency (2015-2017)

![Python](https://img.shields.io/badge/Python-3.10+-blue?style=flat&logo=python)
![Plotly](https://img.shields.io/badge/Plotly-Dash_y_JavaScript-3F4F75?style=flat&logo=plotly)
![Datos](https://img.shields.io/badge/Datos-1.955.977_tuits-orange?style=flat)
![GitHub Pages](https://img.shields.io/badge/Demo-GitHub_Pages-success?style=flat&logo=github)
![Licencia](https://img.shields.io/badge/Licencia-Personal-red)

🔗 **Ver el dashboard:** https://joanna20carrion.github.io/Dashboard-Cuentas-Trol-IRA/

![Captura del dashboard](captura_dashboard.png)

---

## 📌 Descripción

Este proyecto implementa un **dashboard interactivo con vistas enlazadas** para analizar **1.955.977 tuits en inglés** de **1.148 cuentas trol** de la Internet Research Agency de Rusia, publicados entre 2015 y 2017. Combina **análisis de redes**, **procesamiento de lenguaje natural** y **visualización de datos**: lo que se elige en una vista filtra todas las demás.

Proyecto final del curso **Visualización de Datos** de la **Maestría en Ciencia de Datos (UNSA)**.

---

## 🎯 Objetivos

- Analizar cómo se **organizaba la red** de cuentas trol y qué cuentas concentraban la intermediación.
- Identificar el **vocabulario** que distinguía a los trols de derecha de los de izquierda.
- Detectar **cuándo se intensificó la actividad** y qué categoría la lideró.
- Comparar la **estrategia de publicación** (retuits frente a contenido propio) y el **tono** de cada categoría.

---

## 💻 Requisitos

- **Para ver el dashboard:** solo un navegador (Chrome, Edge o Firefox).
- **Para regenerar los datos:** Python 3.10 o superior con pandas, numpy, NLTK, scikit-learn, networkx, umap-learn y plotly.
- **Datos:** [Russian Troll Tweets](https://github.com/fivethirtyeight/russian-troll-tweets) de Darren Linvill y Patrick Warren (Clemson University), publicados por FiveThirtyEight.

---

## 🧠 Características Principales

### Vistas enlazadas
- **Red de menciones y retuits** con comunidades de Louvain, PageRank, intermediación y posiciones ForceAtlas2
- **Términos distintivos** por cuenta y por categoría (TF-IDF)
- **Volumen semanal** por categoría, con la convención, la elección y la investidura marcadas
- **Estrategia de cada categoría**: porcentaje de retuits y tono VADER
- **Río temático** con 8 tópicos LDA
- **Mapa de tuits** proyectado con TF-IDF, TruncatedSVD y UMAP
- **Tabla de tuits** de la selección

### Interacciones
- **Clic** en cuentas, términos, barras, bandas del río y tuits
- **Lazo** para elegir varias cuentas o varios tuits
- **Rectángulo** para elegir un periodo
- Buscador de texto, casillas por categoría y botón para reiniciar filtros

### Diseño
- Paleta **Okabe-Ito** para las categorías y **Paul Tol muted** para los tópicos, legibles con daltonismo
- Títulos, ejes y leyendas en español con unidades

---

## ▶️ Instrucciones de Uso

1. Abre el [dashboard en GitHub Pages](https://joanna20carrion.github.io/Dashboard-Cuentas-Trol-IRA/) o descarga el repositorio y abre `index.html` con doble clic.
2. Espera unos segundos mientras cargan los datos (unos 30 MB).
3. Explora:
   - Haz clic en una cuenta del grafo para ver sus términos, su calendario y sus tuits.
   - Arrastra en la serie semanal para elegir un periodo.
   - Haz clic en una barra de estrategia o en una banda del río para filtrar.
   - Usa **Reiniciar filtros** para volver a la vista general.
4. Para regenerar los datos: `python construir_datos.py ruta/a/proyecto_final_troles`.

---

## 📊 Resultados

- **Red separada por ideología:** los trols de derecha casi nunca nombran a los de izquierda (0,0 % de sus aristas) y los de izquierda a los de derecha solo en el 0,4 %.
- **Mayor intermediación:** una cuenta real, **@realdonaldtrump**, nombrada por 499 cuentas trol.
- **Vocabulario opuesto:** @ten_gop (derecha) se distingue por *londonbridge, nobama, banislam*; @crystal1johnson (izquierda) por *blackhistorymonth, blacktwitter, flintwatercrisis*.
- **Mayor pico de actividad:** la semana de Charlottesville (14 de agosto de 2017), con **58.522 tuits** de trols de derecha.
- **Estrategias distintas:** los trols de izquierda publican **83 % de retuits**, mientras que las noticias locales falsas casi no retuitean y tienen el tono más negativo.

> Nota: los conteos usan todos los tuits; la búsqueda de texto y la tabla de tuits usan una muestra de 50.000 tuits para que la página cargue en el navegador.

---

## 👤 Autora

**Joanna Alexandra Carrión Pérez**  
🎓 Bachiller en Ingeniería Electrónica  
💡 Apasionada por Ciencia de Datos e Inteligencia Artificial  
🔗 ![LinkedIn](https://img.shields.io/badge/LinkedIn-Joanna%20Carrión%20Pérez-blue?style=flat&logo=linkedin) [LinkedIn](https://www.linkedin.com/in/joanna-carrion-perez/)

---

## 🤝 Contribuidores

- Aireen Rosas Sánchez

---

## 📬 Contacto

📧 **joannacarrion14@gmail.com**

---

## 💡 Contribuciones

¡Contribuciones son bienvenidas! Si tienes ideas o mejoras, haz un fork del repo y envía un **pull request**. 🚀
