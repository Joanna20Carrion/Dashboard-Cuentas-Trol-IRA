"""
Genera los archivos de datos de la versión HTML del dashboard (carpeta datos/).

Lee los resultados de procesamiento.py (carpeta data/ del proyecto) y los guarda
como archivos .js con arreglos binarios en base64, para que la página funcione
en GitHub Pages sin servidor de Python.

Uso:  python construir_datos.py  ruta/a/proyecto_final_troles
"""
import base64
import json
import os
import shutil
import sys
from collections import Counter

import numpy as np
import pandas as pd

PROYECTO = sys.argv[1] if len(sys.argv) > 1 else "../proyecto_final_troles"
DATA = os.path.join(PROYECTO, "data")
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "datos")
os.makedirs(SALIDA, exist_ok=True)
N_MUESTRA_TEXTO = 50_000

tuits = pd.read_parquet(os.path.join(DATA, "tuits_procesados.parquet"))
aristas = pd.read_parquet(os.path.join(DATA, "aristas_tuits.parquet"))
mapa = pd.read_parquet(os.path.join(DATA, "mapa_tuits.parquet"))
nodos = pd.read_csv(os.path.join(DATA, "nodos_red.csv"))
palabras = pd.read_csv(os.path.join(DATA, "palabras_tfidf.csv"))
with open(os.path.join(DATA, "config.json"), encoding="utf-8") as f:
    cfg = json.load(f)
CATEGORIAS = cfg["categorias"]
N = len(tuits)


def b64(arreglo):
    return base64.b64encode(np.ascontiguousarray(arreglo).tobytes()).decode("ascii")


def escribir(nombre, variable, contenido):
    ruta = os.path.join(SALIDA, nombre)
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(f"window.{variable} = ")
        json.dump(contenido, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print(f"{nombre}: {os.path.getsize(ruta) / 1e6:.1f} MB")


# ---------------------------------------------------------------- Tuits (un valor por tuit)
autores = np.array(tuits["autor"].cat.categories.astype(str))
autor_cod = tuits["autor"].cat.codes.to_numpy().astype(np.uint16)
cat_autor = (tuits.groupby("autor", observed=True)["categoria"].first()
             .reindex(autores).map({c: i for i, c in enumerate(CATEGORIAS)}).to_numpy().astype(int))
semanas = np.sort(tuits["semana"].unique())
semana_idx = np.searchsorted(semanas, tuits["semana"].to_numpy()).astype(np.uint8)
mes = tuits["fecha"].dt.to_period("M").dt.start_time.to_numpy()
meses = np.sort(np.unique(mes))
mes_idx = np.searchsorted(meses, mes).astype(np.uint8)
# topico + 1 (0 = sin tópico) en los 4 bits bajos, retuit en el bit 4
banderas = ((tuits["topico"].to_numpy().astype(np.int16) + 1) | (tuits["es_retuit"].to_numpy().astype(np.int16) << 4)).astype(np.uint8)
tono = np.clip(np.round(tuits["sentimiento"].to_numpy() * 100), -100, 100).astype(np.int8)

escribir("tuits.js", "DATOS_TUITS", {
    "n": int(N),
    "autor": b64(autor_cod), "semana": b64(semana_idx), "mes": b64(mes_idx),
    "banderas": b64(banderas), "tono": b64(tono),
})

# ---------------------------------------------------------------- Red
nodos = nodos.reset_index(drop=True)
idx_nodo = {c: i for i, c in enumerate(nodos["cuenta"])}
dest = aristas["destino"].astype(str).map(idx_nodo)
validas = dest.notna().to_numpy()
escribir("red.js", "DATOS_RED", {
    "nodos": {
        "cuenta": nodos["cuenta"].tolist(), "es_trol": nodos["es_trol"].astype(int).tolist(),
        "categoria": nodos["categoria"].tolist(),
        "x": nodos["x"].round(1).tolist(), "y": nodos["y"].round(1).tolist(),
        "seguidores": nodos["seguidores"].fillna(0).astype(int).tolist(), "grado": nodos["grado"].astype(int).tolist(),
        "intermediacion": nodos["intermediacion"].round(4).tolist(), "pagerank": nodos["pagerank"].round(5).tolist(),
        "comunidad": nodos["comunidad"].astype(int).tolist(),
    },
    "arista_fila": b64(aristas["fila"].to_numpy()[validas].astype(np.uint32)),
    "arista_destino": b64(dest[validas].to_numpy().astype(np.uint16)),
})

# ---------------------------------------------------------------- Muestra con texto (mapa + muestra al azar)
rng = np.random.default_rng(0)
filas_mapa = mapa["fila"].to_numpy()
resto = np.setdiff1d(np.arange(N), filas_mapa)
extra = rng.choice(resto, N_MUESTRA_TEXTO - len(filas_mapa), replace=False)
muestra = np.sort(np.concatenate([filas_mapa, extra]))
sub = tuits.iloc[muestra]
escribir("textos.js", "DATOS_TEXTO", {
    "fila": muestra.astype(int).tolist(),
    "hora": sub["fecha"].dt.strftime("%d/%m/%Y %H:%M").tolist(),
    "texto": sub["texto"].astype(str).tolist(),
    "limpio": sub["limpio"].astype(str).tolist(),
})

# ---------------------------------------------------------------- Mapa, términos y configuración
conteo_ref = Counter()
for texto in tuits["limpio"].to_numpy()[rng.choice(N, 300_000, replace=False)]:
    conteo_ref.update(texto.split())
total_ref = sum(conteo_ref.values())
ref = {p: c for p, c in conteo_ref.items() if c >= 3}

tfidf = {}
for cuenta, g in palabras.groupby("cuenta"):
    g = g.nlargest(15, "tfidf")
    tfidf[cuenta] = [g["termino"].tolist(), g["tfidf"].round(4).tolist()]

escribir("general.js", "DATOS_GENERAL", {
    "categorias": CATEGORIAS, "colores": cfg["colores"], "topicos": cfg["topicos"],
    "colores_topicos": cfg["colores_topicos"],
    "autores": autores.tolist(), "cat_autor": cat_autor.tolist(),
    "semanas": [str(pd.Timestamp(s).date()) for s in semanas],
    "meses": [str(pd.Timestamp(m).date()) for m in meses],
    "mapa": {"fila": filas_mapa.astype(int).tolist(), "x": mapa["x"].round(3).tolist(), "y": mapa["y"].round(3).tolist()},
    "tfidf": tfidf, "ref": ref, "total_ref": int(total_ref),
})

# Plotly local, para no depender de internet
import plotly
origen = os.path.join(os.path.dirname(plotly.__file__), "package_data", "plotly.min.js")
shutil.copy(origen, os.path.join(SALIDA, "plotly.min.js"))
print("plotly.min.js copiado")
