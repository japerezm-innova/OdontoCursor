// Odontodiagrama App - Sistema Completo
const OdontoDiagramaApp = {
    // Datos cargados
    arancel: [],
    imgPiezas: [],
    shapes: [],
    
    // Estado de la aplicación
    selectedButton: null,
    selectedPrestacion: null,
    selectedCaras: [],
    prestacionesList: [], // Lista de prestaciones aplicadas
    
    // Referencias DOM
    diagramImage: null,
    shapesCanvas: null,
    shapesSVG: null,
    ctx: null,
    
    // Mapeo de caras
    carasMap: {
        'Lingual': 'P/L',
        'Mesial': 'M',
        'Vestibular': 'V',
        'Distal': 'D',
        'Oclusal/Incisal': 'O/I',
        'Cervical anterior': 'V',
        'Cervical posterior': 'P/L'
    },
    
    // Caras disponibles
    carasDisponibles: ['Lingual', 'Mesial', 'Vestibular', 'Distal', 'Oclusal/Incisal', 'Cervical anterior', 'Cervical posterior'],
    
    // Factor de conversión twips a píxeles (1 twip = 1/15 pixels a 96 DPI)
    TWIPS_TO_PIXELS: 1/15,

// Inicialización
    init: function() {
        this.diagramImage = document.getElementById('odontodiagramImage');
        this.shapesCanvas = document.getElementById('shapesCanvas');
        this.shapesSVG = document.getElementById('shapesSVG');
        
        if (this.shapesCanvas) {
            this.ctx = this.shapesCanvas.getContext('2d');
        }
        
        // Cargar datos
        this.loadData().then(() => {
            this.setupUI();
            this.setupEventListeners();
            this.setupImage();
        });
    },
    
    // Cargar datos JSON
    loadData: async function() {
        try {
            const [arancel, imgPiezas, shapes] = await Promise.all([
                fetch('json/Arancel.json').then(r => {
                    if (!r.ok) throw new Error(`Error cargando Arancel.json: ${r.status}`);
                    return r.json();
                }),
                fetch('json/ImgPieza.json').then(r => {
                    if (!r.ok) throw new Error(`Error cargando ImgPieza.json: ${r.status}`);
                    return r.json();
                }),
                fetch('json/Shapes.json').then(r => {
                    if (!r.ok) throw new Error(`Error cargando Shapes.json: ${r.status}`);
                    return r.json();
                })
            ]);
            
            this.arancel = arancel;
            this.imgPiezas = imgPiezas;
            this.shapes = shapes;
            
            console.log('Datos cargados exitosamente:', {
                arancel: this.arancel.length,
                imgPiezas: this.imgPiezas.length,
                shapes: this.shapes.length
            });
            
            // Verificar botones disponibles
            const botonesDisponibles = [...new Set(this.arancel.map(p => p.Boton).filter(b => b !== null))];
            console.log('Botones con prestaciones:', botonesDisponibles.sort((a, b) => a - b));
        } catch (error) {
            console.error('Error cargando datos:', error);
            alert('Error al cargar los datos. Por favor, verifique que los archivos JSON estén disponibles.');
        }
    },
    
    // Configurar UI
    setupUI: function() {
        this.createButtons();
        this.createSensitiveAreas();
        this.updatePrestacionesTable();
    },
    
    // Crear botones
    createButtons: function() {
        const prestacionesContainer = document.getElementById('prestacionesButtons');
        const operacionesContainer = document.getElementById('operacionesButtons');
        
        // Botones de prestaciones (1-11)
        for (let i = 1; i <= 11; i++) {
            const button = document.createElement('button');
            button.className = 'prestacion-button';
            button.dataset.buttonId = i;
            button.innerHTML = `<img src="Images/Boton${i}.png" alt="Botón ${i}" onerror="this.style.display='none'; this.parentElement.innerHTML='Btn ${i}'" />`;
            button.addEventListener('click', () => this.handleButtonClick(i));
            prestacionesContainer.appendChild(button);
        }
        
        // Botones de operaciones (12-15)
        for (let i = 12; i <= 15; i++) {
            const button = document.createElement('button');
            button.className = 'operacion-button';
            button.dataset.buttonId = i;
            button.innerHTML = `<img src="Images/Boton${i}.png" alt="Botón ${i}" onerror="this.style.display='none'; this.parentElement.innerHTML='Btn ${i}'" />`;
            button.addEventListener('click', () => this.handleButtonClick(i));
            operacionesContainer.appendChild(button);
        }
    },
    
    // Crear áreas sensibles
    createSensitiveAreas: function() {
        const container = document.getElementById('sensitiveAreas');
        container.innerHTML = ''; // Limpiar si ya existen
        
        this.imgPiezas.forEach(pieza => {
            const area = document.createElement('div');
            area.className = 'sensitive-area';
            area.dataset.piezaIndex = pieza.Index;
            area.title = `Pieza ${pieza.Index}`;
            
            area.addEventListener('click', () => this.handlePiezaClick(pieza.Index));
            
            container.appendChild(area);
        });
        
        // Actualizar posiciones cuando la imagen esté lista
        if (this.diagramImage && this.diagramImage.complete) {
            this.updateSensitiveAreas();
        }
    },
    
    // Configurar imagen
    setupImage: function() {
        if (this.diagramImage) {
            this.diagramImage.onload = () => {
                this.resizeCanvas();
                this.updateSensitiveAreas();
            };
            
            if (this.diagramImage.complete) {
                this.resizeCanvas();
                this.updateSensitiveAreas();
            }
        }
    },
    
    // Redimensionar canvas
    resizeCanvas: function() {
        if (this.shapesCanvas && this.diagramImage) {
            const container = this.diagramImage.parentElement;
            const imgWidth = this.diagramImage.offsetWidth || this.diagramImage.clientWidth;
            const imgHeight = this.diagramImage.offsetHeight || this.diagramImage.clientHeight;
            
            this.shapesCanvas.width = imgWidth;
            this.shapesCanvas.height = imgHeight;
            this.shapesCanvas.style.width = imgWidth + 'px';
            this.shapesCanvas.style.height = imgHeight + 'px';
            
            this.redrawShapes();
        }
    },
    
    // Actualizar áreas sensibles
    updateSensitiveAreas: function() {
        if (!this.diagramImage) return;
        
        const imgWidth = this.diagramImage.offsetWidth || this.diagramImage.clientWidth;
        const imgHeight = this.diagramImage.offsetHeight || this.diagramImage.clientHeight;
        const naturalWidth = this.diagramImage.naturalWidth || imgWidth;
        const naturalHeight = this.diagramImage.naturalHeight || imgHeight;
        
        // Asumir que las coordenadas originales en twips corresponden a un tamaño base
        // Si naturalWidth está disponible, usarlo; sino, usar un tamaño base estimado
        // Basado en el máximo de coordenadas en ImgPieza.json (aprox 6300 twips = 420px)
        const baseWidth = naturalWidth > 0 ? naturalWidth : 6300 * this.TWIPS_TO_PIXELS;
        const baseHeight = naturalHeight > 0 ? naturalHeight : 4000 * this.TWIPS_TO_PIXELS;
        
        const scaleX = imgWidth / baseWidth;
        const scaleY = imgHeight / baseHeight;
        
        const areas = document.querySelectorAll('.sensitive-area');
        areas.forEach(area => {
            const piezaIndex = parseInt(area.dataset.piezaIndex);
            const pieza = this.imgPiezas.find(p => p.Index === piezaIndex);
            
            if (pieza) {
                const left = this.twipsToPixels(pieza.Left, scaleX);
                const top = this.twipsToPixels(pieza.Top, scaleY);
                const width = this.twipsToPixels(pieza.Width, scaleX);
                const height = this.twipsToPixels(pieza.Height, scaleY);
                
                area.style.left = left + 'px';
                area.style.top = top + 'px';
                area.style.width = width + 'px';
                area.style.height = height + 'px';
            }
        });
    },

// Configurar event listeners
    setupEventListeners: function() {
        // Modales
        const prestacionModal = document.getElementById('prestacionModal');
        const carasModal = document.getElementById('carasModal');
        
        document.querySelectorAll('.close-modal').forEach(closeBtn => {
            closeBtn.addEventListener('click', () => {
                prestacionModal.style.display = 'none';
                carasModal.style.display = 'none';
            });
        });
        
        window.addEventListener('click', (e) => {
            if (e.target === prestacionModal) {
                prestacionModal.style.display = 'none';
            }
            if (e.target === carasModal) {
                carasModal.style.display = 'none';
            }
        });
        
        // Confirmar caras
        document.getElementById('confirmCarasBtn').addEventListener('click', () => {
            this.confirmCaras();
        });
        
        // Redimensionar canvas al cambiar tamaño de ventana
        window.addEventListener('resize', () => {
            setTimeout(() => {
                this.resizeCanvas();
                this.updateSensitiveAreas();
            }, 100);
        });
    },
    
    // Manejar click en botón
    handleButtonClick: function(buttonId) {
        console.log('Botón clickeado:', buttonId);
        console.log('Arancel cargado:', this.arancel.length, 'prestaciones');
        console.log('Primeras prestaciones:', this.arancel.slice(0, 3));
        
        this.selectedButton = buttonId;
        this.selectedPrestacion = null;
        this.selectedCaras = [];
        
        // Asegurar que buttonId sea número para comparación correcta
        const buttonIdNum = parseInt(buttonId);
        
        // Obtener prestaciones asociadas al botón (comparar como números)
        const prestaciones = this.arancel.filter(p => {
            const botonPrestacion = parseInt(p.Boton);
            return botonPrestacion === buttonIdNum;
        });
        
        console.log(`Prestaciones encontradas para botón ${buttonId}:`, prestaciones.length);
        
        if (prestaciones.length === 0) {
            alert(`No hay prestaciones asociadas al botón ${buttonId}`);
            console.log('Todos los botones en arancel:', this.arancel.map(p => p.Boton));
            return;
        }
        
        // Si solo hay una prestación, seleccionarla directamente
        if (prestaciones.length === 1) {
            this.selectPrestacion(prestaciones[0]);
        } else {
            // Mostrar modal de selección
            this.showPrestacionesModal(prestaciones);
        }
    },
    
    // Mostrar modal de prestaciones
    showPrestacionesModal: function(prestaciones) {
        const modal = document.getElementById('prestacionModal');
        const list = document.getElementById('prestacionesList');
        
        list.innerHTML = '';
        
        prestaciones.forEach(prestacion => {
            const item = document.createElement('div');
            item.className = 'prestacion-item';
            item.textContent = prestacion.Prestacion;
            item.addEventListener('click', () => {
                this.selectPrestacion(prestacion);
                modal.style.display = 'none';
            });
            list.appendChild(item);
        });
        
        modal.style.display = 'block';
    },
    
    // Seleccionar prestación
    selectPrestacion: function(prestacion) {
        this.selectedPrestacion = prestacion;
        
        // Verificar si necesita selección de caras
        if (prestacion.SimCom === 'S' || prestacion.SimCom === 'C') {
            this.showCarasModal(prestacion.SimCom === 'C');
        } else {
            // Prestación lista para aplicar
            this.selectedCaras = [];
        }
    },
    
    // Mostrar modal de caras
    showCarasModal: function(multiple) {
        const modal = document.getElementById('carasModal');
        const list = document.getElementById('carasList');
        
        list.innerHTML = '';
        this.selectedCaras = multiple ? [] : [null];
        
        this.carasDisponibles.forEach(cara => {
            const item = document.createElement('label');
            item.className = 'cara-item';
            
            const checkbox = document.createElement('input');
            checkbox.type = multiple ? 'checkbox' : 'radio';
            checkbox.name = multiple ? 'caras' : 'cara';
            checkbox.value = cara;
            
            checkbox.addEventListener('change', () => {
                if (multiple) {
                    if (checkbox.checked) {
                        this.selectedCaras.push(cara);
                    } else {
                        this.selectedCaras = this.selectedCaras.filter(c => c !== cara);
                    }
                } else {
                    this.selectedCaras = [cara];
                }
            });
            
            item.appendChild(checkbox);
            item.appendChild(document.createTextNode(cara));
            list.appendChild(item);
        });
        
        modal.style.display = 'block';
    },
    
    // Confirmar selección de caras
    confirmCaras: function() {
        const modal = document.getElementById('carasModal');
        modal.style.display = 'none';
    },
    
    // Manejar click en pieza
    handlePiezaClick: function(piezaIndex) {
        if (!this.selectedPrestacion) {
            alert('Por favor seleccione una prestación primero');
            return;
        }
        
        // Agregar prestación a la lista
        this.addPrestacionToList(piezaIndex);
        
        // Dibujar shapes correspondientes
        this.drawShapesForPrestacion(piezaIndex);
    },
    
    // Agregar prestación a la lista
    addPrestacionToList: function(piezaIndex) {
        const prestacion = {
            id: Date.now(),
            prestacion: this.selectedPrestacion,
            pieza: piezaIndex,
            caras: [...this.selectedCaras],
            valorSinDescuento: this.selectedPrestacion.ValorSinDescuento,
            valorConDescuento: this.selectedPrestacion.ValorSinDescuento * 0.9
        };
        
        this.prestacionesList.push(prestacion);
        this.updatePrestacionesTable();
    },
    
    // Actualizar tabla de prestaciones
    updatePrestacionesTable: function() {
        const tbody = document.getElementById('prestacionesTableBody');
        tbody.innerHTML = '';
        
        let totalSinDescuento = 0;
        let totalConDescuento = 0;
        
        this.prestacionesList.forEach(item => {
            const row = document.createElement('tr');
            
            // Columna 1: Icono (vacío por ahora)
            const iconCell = document.createElement('td');
            iconCell.className = 'icon-cell';
            row.appendChild(iconCell);
            
            // Columna 2: Prestación + caras
            const prestacionCell = document.createElement('td');
            let prestacionText = item.prestacion.Prestacion;
            if (item.caras.length > 0 && item.caras[0]) {
                const carasAbbr = item.caras.map(c => this.carasMap[c]).join(' ');
                prestacionText += ' ' + carasAbbr;
            }
            prestacionCell.textContent = prestacionText;
            row.appendChild(prestacionCell);
            
            // Columna 3: Pieza
            const piezaCell = document.createElement('td');
            piezaCell.textContent = item.pieza;
            row.appendChild(piezaCell);
            
            // Columna 4: Valor Sin Descuento
            const valorSinCell = document.createElement('td');
            valorSinCell.textContent = this.formatCurrency(item.valorSinDescuento);
            row.appendChild(valorSinCell);
            
            // Columna 5: Valor Con Descuento
            const valorConCell = document.createElement('td');
            valorConCell.textContent = this.formatCurrency(item.valorConDescuento);
            row.appendChild(valorConCell);
            
            tbody.appendChild(row);
            
            totalSinDescuento += item.valorSinDescuento;
            totalConDescuento += item.valorConDescuento;
        });
        
        // Actualizar totales
        document.getElementById('totalSinDescuento').textContent = this.formatCurrency(totalSinDescuento);
        document.getElementById('totalConDescuento').textContent = this.formatCurrency(totalConDescuento);
    },
    
    // Dibujar shapes para prestación
    drawShapesForPrestacion: function(piezaIndex) {
        if (!this.selectedPrestacion) return;
        
        const buttonId = this.selectedPrestacion.Boton;
        let shapesToDraw = [];
        
        // Determinar shapes según botón
        switch(buttonId) {
            case 4: // FOTOCURADO
                // Formato: shpP{Pieza}CA
                // Index de caras: 1=superior/occlusal, 2-5=caras en sentido horario
                const shapeName = `shpP${piezaIndex}CA`;
                const fotocuradoShapes = this.shapes.filter(s => s.Name === shapeName);
                
                if (this.selectedCaras.length > 0) {
                    // Filtrar por caras seleccionadas
                    this.selectedCaras.forEach(cara => {
                        const caraIndex = this.getCaraIndex(cara);
                        if (caraIndex > 0) {
                            const shape = fotocuradoShapes.find(s => s.Index === caraIndex);
                            if (shape) shapesToDraw.push(shape);
                        }
                    });
                } else {
                    // Dibujar todas las caras
                    shapesToDraw.push(...fotocuradoShapes);
                }
                break;
            case 5: // ENDODONCIA
                const endoShapes = this.shapes.filter(s => s.Name === 'shpVCon' && s.Index === piezaIndex);
                shapesToDraw.push(...endoShapes);
                break;
            case 6: // Extracción
                const ex1Shapes = this.shapes.filter(s => s.Name === 'linVEx1' && s.Index === piezaIndex);
                const ex2Shapes = this.shapes.filter(s => s.Name === 'linVEx2' && s.Index === piezaIndex);
                shapesToDraw.push(...ex1Shapes, ...ex2Shapes);
                break;
            case 7: // CORONA
                const coronaShapes = this.shapes.filter(s => s.Name === 'shpVCor' && s.Index === piezaIndex);
                shapesToDraw.push(...coronaShapes);
                break;
            case 9: // INCRUSTACIÓN
                const metShapes = this.shapes.filter(s => s.Name === 'shpVMet' && s.Index === piezaIndex);
                shapesToDraw.push(...metShapes);
                break;
            case 10: // VIDRIO IONOMERO
            case 15: // También puede ser botón 15 según Arancel.json
                // Buscar shapes de vidrio ionómero (puede ser shpVVid, SHPVIDV, SHPVIDL)
                if (this.selectedCaras.length > 0) {
                    this.selectedCaras.forEach(cara => {
                        if (cara === 'Cervical anterior') {
                            // Buscar SHPVIDV o shpVVid con cara V
                            let vidShapes = this.shapes.filter(s => 
                                (s.Name === 'SHPVIDV' || s.Name === 'shpVVid') && s.Index === piezaIndex
                            );
                            if (vidShapes.length === 0) {
                                // Fallback: buscar cualquier shpVVid
                                vidShapes = this.shapes.filter(s => s.Name === 'shpVVid' && s.Index === piezaIndex);
                            }
                            shapesToDraw.push(...vidShapes);
                        } else if (cara === 'Cervical posterior') {
                            // Buscar SHPVIDL o shpVVid con cara P/L
                            let vidShapes = this.shapes.filter(s => 
                                (s.Name === 'SHPVIDL' || s.Name === 'shpVVid') && s.Index === piezaIndex
                            );
                            if (vidShapes.length === 0) {
                                // Fallback: buscar cualquier shpVVid
                                vidShapes = this.shapes.filter(s => s.Name === 'shpVVid' && s.Index === piezaIndex);
                            }
                            shapesToDraw.push(...vidShapes);
                        }
                    });
                } else {
                    // Sin caras seleccionadas, buscar cualquier shape de vidrio
                    const vidShapes = this.shapes.filter(s => 
                        (s.Name === 'shpVVid' || s.Name === 'SHPVIDV' || s.Name === 'SHPVIDL') && s.Index === piezaIndex
                    );
                    shapesToDraw.push(...vidShapes);
                }
                break;
        }
        
        // Dibujar shapes
        shapesToDraw.forEach(shape => {
            this.drawShape(shape);
        });
    },
    
    // Obtener índice de cara
    getCaraIndex: function(cara) {
        const indices = {
            'Oclusal/Incisal': 1,
            'Mesial': 2,
            'Vestibular': 3,
            'Distal': 4,
            'Lingual': 5
        };
        return indices[cara] || 0;
    },
    
    
    // Dibujar shape individual
    drawShape: function(shape) {
        if (!this.ctx) return;
        
        // Obtener dimensiones de la imagen
        const imgWidth = this.diagramImage.offsetWidth || this.diagramImage.clientWidth;
        const imgHeight = this.diagramImage.offsetHeight || this.diagramImage.clientHeight;
        const naturalWidth = this.diagramImage.naturalWidth || imgWidth;
        const naturalHeight = this.diagramImage.naturalHeight || imgHeight;
        
        // Calcular escala (asumiendo que las coordenadas en twips son para la imagen a tamaño natural)
        // Si no tenemos naturalWidth, asumimos que las coordenadas ya están en píxeles de la imagen
        const scaleX = naturalWidth > 0 ? imgWidth / naturalWidth : 1;
        const scaleY = naturalHeight > 0 ? imgHeight / naturalHeight : 1;
        
        this.ctx.save();
        
        // Configurar estilo
        if (shape.FillColor !== null) {
            const fillColor = this.vb6ColorToHex(shape.FillColor);
            this.ctx.fillStyle = fillColor;
        }
        
        if (shape.BorderColor !== null) {
            const borderColor = this.vb6ColorToHex(shape.BorderColor);
            this.ctx.strokeStyle = borderColor;
        }
        
        if (shape.BorderWidth !== null) {
            this.ctx.lineWidth = shape.BorderWidth;
        }
        
        // Calcular escala para shapes (mismo método que áreas sensibles)
        const baseWidth = naturalWidth > 0 ? naturalWidth : 6300 * this.TWIPS_TO_PIXELS;
        const baseHeight = naturalHeight > 0 ? naturalHeight : 4000 * this.TWIPS_TO_PIXELS;
        const shapeScaleX = imgWidth / baseWidth;
        const shapeScaleY = imgHeight / baseHeight;
        
        // Dibujar según tipo
        if (shape.Shape === 2 || (shape.Shape === null && shape.Height !== null && shape.Width !== null)) {
            // Rectángulo o forma con dimensiones
            const left = this.twipsToPixels(shape.Left, shapeScaleX);
            const top = this.twipsToPixels(shape.Top, shapeScaleY);
            const width = this.twipsToPixels(shape.Width, shapeScaleX);
            const height = this.twipsToPixels(shape.Height, shapeScaleY);
            
            if (shape.FillColor !== null && shape.FillStyle !== null && shape.FillStyle === 0) {
                this.ctx.fillRect(left, top, width, height);
            }
            if (shape.BorderColor !== null) {
                this.ctx.strokeRect(left, top, width, height);
            }
        } else if (shape.Shape === 3) {
            // Círculo/Elipse
            const left = this.twipsToPixels(shape.Left, shapeScaleX);
            const top = this.twipsToPixels(shape.Top, shapeScaleY);
            const width = this.twipsToPixels(shape.Width, shapeScaleX);
            const height = this.twipsToPixels(shape.Height, shapeScaleY);
            
            this.ctx.beginPath();
            this.ctx.ellipse(left + width/2, top + height/2, width/2, height/2, 0, 0, 2 * Math.PI);
            
            if (shape.FillColor !== null && shape.FillStyle !== null && shape.FillStyle === 0) {
                this.ctx.fill();
            }
            if (shape.BorderColor !== null) {
                this.ctx.stroke();
            }
        } else if (shape.x1 !== null && shape.x2 !== null && shape.y1 !== null && shape.y2 !== null) {
            // Línea
            const x1 = this.twipsToPixels(shape.x1, shapeScaleX);
            const y1 = this.twipsToPixels(shape.y1, shapeScaleY);
            const x2 = this.twipsToPixels(shape.x2, shapeScaleX);
            const y2 = this.twipsToPixels(shape.y2, shapeScaleY);
            
            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    },
    
    // Redibujar todos los shapes
    redrawShapes: function() {
        if (!this.ctx) return;
        
        // Limpiar canvas
        this.ctx.clearRect(0, 0, this.shapesCanvas.width, this.shapesCanvas.height);
        
        // Guardar estado de prestación seleccionada
        const savedPrestacion = this.selectedPrestacion;
        const savedCaras = [...this.selectedCaras];
        
        // Redibujar todas las prestaciones aplicadas
        this.prestacionesList.forEach(item => {
            this.selectedPrestacion = item.prestacion;
            this.selectedCaras = item.caras;
            this.drawShapesForPrestacion(item.pieza);
        });
        
        // Restaurar estado
        this.selectedPrestacion = savedPrestacion;
        this.selectedCaras = savedCaras;
    },
    
    // Convertir twips a píxeles
    // Las coordenadas en twips están en relación al tamaño original de la imagen en VB6
    // Necesitamos escalar según el tamaño actual de la imagen
    twipsToPixels: function(twips, scale = 1) {
        if (twips === null || twips === undefined) return 0;
        // Convertir twips a píxeles base (1 twip = 1/15 pixels a 96 DPI)
        const basePixels = twips * this.TWIPS_TO_PIXELS;
        // Aplicar escala si se proporciona
        return basePixels * scale;
    },
    
    // Convertir color VB6 a HEX
    vb6ColorToHex: function(vb6Color) {
        if (vb6Color === null || vb6Color === undefined) return '#000000';
        
        // VB6 usa colores BGR (Blue-Green-Red) en lugar de RGB
        const b = (vb6Color & 0xFF0000) >> 16;
        const g = (vb6Color & 0x00FF00) >> 8;
        const r = vb6Color & 0x0000FF;
        
        return '#' + 
            r.toString(16).padStart(2, '0') + 
            g.toString(16).padStart(2, '0') + 
            b.toString(16).padStart(2, '0');
    },
    
    // Formatear moneda
    formatCurrency: function(value) {
        return new Intl.NumberFormat('es-CL', {
            style: 'currency',
            currency: 'CLP',
            minimumFractionDigits: 0
        }).format(value);
    }
};

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    OdontoDiagramaApp.init();
});