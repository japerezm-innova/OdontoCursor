# Odontodiagrama - Sistema Completo

## Instrucciones para ejecutar

### Problema de CORS
Los navegadores bloquean las peticiones `fetch()` cuando se abre un archivo HTML directamente con `file://`. Por eso necesitas usar un servidor HTTP local.

### Opción 1: Usar el servidor Python (Recomendado)

1. Abre una terminal en la carpeta del proyecto
2. Ejecuta:
   ```bash
   python3 server.py
   ```
   
   O si prefieres usar el script:
   ```bash
   ./start-server.sh
   ```

3. Abre tu navegador y ve a:
   ```
   http://localhost:8000/index.html
   ```

4. Para detener el servidor, presiona `Ctrl+C` en la terminal

### Opción 2: Usar otro servidor local

Si tienes Node.js instalado:
```bash
npx http-server -p 8000
```

Si tienes PHP instalado:
```bash
php -S localhost:8000
```

## Estructura del proyecto

```
odontodiagrama/
├── index.html          # HTML principal
├── script.js          # Lógica JavaScript
├── styles.css         # Estilos CSS
├── json/
│   ├── Arancel.json   # Prestaciones y sus botones
│   ├── ImgPieza.json  # Coordenadas de las 32 piezas
│   └── Shapes.json    # Formas gráficas para dibujar
├── Images/
│   ├── ODONTO2.bmp    # Imagen del odontodiagrama
│   └── Boton*.png     # Imágenes de los botones
└── server.py          # Servidor HTTP simple
```

## Uso

1. Abre la aplicación en el navegador usando el servidor local
2. Haz clic en un botón de prestación (1-11) o operación (12-15)
3. Si hay múltiples prestaciones, selecciona una del modal
4. Si la prestación requiere caras (SimCom = S o C), selecciona las caras
5. Haz clic en una pieza del odontodiagrama para aplicar la prestación
6. La prestación aparecerá en la lista con su valor calculado

## Notas

- Las coordenadas están en **twips** (sistema VB6)
- La imagen ODONTO2.bmp se mantiene en su resolución original
- Los shapes se dibujan sobre la imagen usando canvas
- El descuento aplicado es del 10% (valor con descuento = valor sin descuento × 0.9)
