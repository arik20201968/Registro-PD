// Variables globales
const { jsPDF } = window.jspdf;
let entries = [];
let currentPage = 1;
const entriesPerPage = 5;
let entryToDelete = null;

// Inicialización
document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('entryDate').value = new Date().toISOString().split('T')[0];

    document.getElementById('intensity').oninput = function () {
        document.getElementById('intensityValue').textContent = this.value;
    };

    document.getElementById('reevaluated_intensity').oninput = function () {
        document.getElementById('reevaluatedIntensityValue').textContent = this.value;
    };

    loadThemePreference();
    loadEntries();
    setupProgressBar();
    loadNames();

    // Configurar el botón de confirmación de eliminación
    document.getElementById('confirmDeleteButton').addEventListener('click', function () {
        if (entryToDelete !== null) {
            deleteEntry(entryToDelete);
            entryToDelete = null;
            closeModal();
        }
    });
});

// Configurar barra de progreso
function setupProgressBar() {
    const inputs = document.querySelectorAll('.section input:not([type="hidden"]), .section textarea, .section select, #cognitive_distortion');
    const progressBar = document.getElementById('progressBar');

    function updateProgress() {
        if (!progressBar) {
            console.warn('Elemento progressBar no encontrado');
            return;
        }

        let filledCount = 0;
        inputs.forEach(input => {
            if (input.type === 'date' && input.value) {
                filledCount++;
            } else if (input.type !== 'date' && input.value.trim() !== '') {
                filledCount++;
            }
        });

        const progress = inputs.length > 0 ? (filledCount / inputs.length) * 100 : 0;
        progressBar.style.width = `${progress}%`;
    }

    inputs.forEach(input => {
        input.addEventListener('input', updateProgress);
        input.addEventListener('change', updateProgress);
    });

    updateProgress();
}

// Tema claro/oscuro
function loadThemePreference() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);

    const themeToggle = document.getElementById('themeToggle');
    if (theme === 'dark') {
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
}

document.getElementById('themeToggle').addEventListener('click', function () {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
});

// Cargar nombres
function loadNames() {
    const patientInput = document.getElementById('patientNameInput');
    const psychologistInput = document.getElementById('psychologistNameInput');
    const locationInput = document.getElementById('locationInput');

    if (!patientInput || !psychologistInput || !locationInput) {
        console.warn('Algunos elementos de entrada de nombres no se encontraron');
        return;
    }

    // Cargar valores desde localStorage
    patientInput.value = localStorage.getItem('patientName') || '';
    psychologistInput.value = localStorage.getItem('psychologistName') || '';
    locationInput.value = localStorage.getItem('location') || '';

    // Guardar valores en localStorage al cambiar el contenido
    patientInput.addEventListener('change', () => localStorage.setItem('patientName', patientInput.value));
    psychologistInput.addEventListener('change', () => localStorage.setItem('psychologistName', psychologistInput.value));
    locationInput.addEventListener('change', () => localStorage.setItem('location', locationInput.value));
}

// Guardar registro
function saveEntry() {
    const entry = {
        id: Date.now(),
        date: document.getElementById('entryDate').value,
        where: document.getElementById('where').value,
        doing: document.getElementById('doing').value,
        what_happened: document.getElementById('what_happened').value,
        automatic_thoughts: document.getElementById('automatic_thoughts').value,
        cognitive_distortion: document.getElementById('cognitive_distortion').value,
        emotion: document.getElementById('emotion').value,
        intensity: document.getElementById('intensity').value,
        evidence_for: document.getElementById('evidence_for').value,
        evidence_against: document.getElementById('evidence_against').value,
        friend_advice: document.getElementById('friend_advice').value,
        alternative_thought: document.getElementById('alternative_thought').value,
        reevaluated_emotion: document.getElementById('reevaluated_emotion').value,
        reevaluated_intensity: document.getElementById('reevaluated_intensity').value,
        action_plan: document.getElementById('action_plan').value
    };

    try {
        const savedEntries = JSON.parse(localStorage.getItem('thoughtRecords')) || [];
        savedEntries.push(entry);

        localStorage.setItem('thoughtRecords', JSON.stringify(savedEntries));
        showToast('Registro guardado correctamente', 'success');
    } catch (error) {
        console.error('Error al guardar registro:', error);
        showToast('Error al guardar el registro', 'error');
        return;
    }

    // Limpiar solo los campos de las secciones
    document.querySelectorAll('.section input, .section textarea, .section select').forEach(el => {
        el.value = '';
    });

    // Limpiar dropdown personalizado
    const customSelectSelected = document.querySelector('#cognitive_distortion_custom .select-selected');
    const customSelectOptions = document.querySelectorAll('#cognitive_distortion_custom .select-items div');
    if (customSelectSelected) {
        customSelectSelected.innerHTML = 'Seleccione una distorsión cognitiva...';
        customSelectOptions.forEach(opt => opt.classList.remove('same-as-selected'));
    }

    document.getElementById('entryDate').value = new Date().toISOString().split('T')[0];

    document.getElementById('intensity').value = 50;
    document.getElementById('intensityValue').textContent = '50';
    document.getElementById('reevaluated_intensity').value = 50;
    document.getElementById('reevaluatedIntensityValue').textContent = '50';

    loadEntries();
    setupProgressBar();
}

// Cargar registros
function loadEntries() {
    try {
        const savedEntries = JSON.parse(localStorage.getItem('thoughtRecords')) || [];
        entries = savedEntries.sort((a, b) => new Date(b.date) - new Date(a.date));
    } catch (error) {
        console.error('Error al cargar registros desde localStorage:', error);
        entries = [];
    }
    renderEntries();
    renderPagination();
}

function formatEntryDate(dateString) {
    const date = new Date(dateString.includes('T') ? dateString : dateString + 'T00:00:00');
    return date.toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Mostrar registros con botones de acción
function renderEntries() {
    const entriesContainer = document.getElementById('entries');
    if (!entriesContainer) {
        console.warn('Contenedor de entradas no encontrado');
        return;
    }

    entriesContainer.innerHTML = '';

    if (entries.length === 0) {
        entriesContainer.innerHTML = '<div class="no-entries"><p>No hay registros guardados todavía.</p></div>';
        return;
    }

    const startIndex = (currentPage - 1) * entriesPerPage;
    const endIndex = Math.min(startIndex + entriesPerPage, entries.length);

    for (let i = startIndex; i < endIndex; i++) {
        const entry = entries[i];

        const entryElement = document.createElement('div');
        entryElement.className = 'entry';
        entryElement.innerHTML = `
            <div class="entry-header">
                <div class="entry-header-top">
                    <h3>Registro del día</h3>
                    <span class="entry-date">${formatEntryDate(entry.date)}</span>
                </div>
                <div class="entry-actions">
                    <button class="secondary" onclick="previewSinglePDF(${entry.id})" title="Previsualizar">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="secondary" onclick="downloadSinglePDF(${entry.id})" title="Descargar">
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="danger" onclick="confirmDeleteEntry(${entry.id})" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="entry-content">
                <div class="entry-section">
                    <h4>Situación:</h4>
                    <p><strong>Dónde:</strong> ${entry.where || 'No especificado'}</p>
                    <p><strong>Qué hacía:</strong> ${entry.doing || 'No especificado'}</p>
                    <p><strong>Qué pasó:</strong> ${entry.what_happened || 'No especificado'}</p>
                </div>
                <div class="entry-section">
                    <h4>Pensamientos automáticos:</h4>
                    <p>${entry.automatic_thoughts || 'No especificado'}</p>
                    ${entry.cognitive_distortion ? `<p><strong>Distorsión:</strong><br><em>${getCognitiveDistortionName(entry.cognitive_distortion)}</em></p>` : ''}
                </div>
                <div class="entry-section">
                    <h4>Emoción:</h4>
                    <p><strong>${entry.emotion || 'No especificada'}</strong> - Intensidad: ${entry.intensity}/100</p>
                </div>
                <div class="entry-section">
                    <h4>Resultado:</h4>
                    <p><strong>${entry.reevaluated_emotion || 'No especificada'}</strong> - Nueva intensidad: ${entry.reevaluated_intensity}/100</p>
                </div>
            </div>
        `;

        entriesContainer.appendChild(entryElement);
    }
}

function getCognitiveDistortionName(value) {
    const distortions = {
        'pensamiento_polarizado': 'Pensamiento Polarizado (Interpretar situaciones en extremos absolutos, sin puntos intermedios)',
        'sobregeneralizacion': 'Sobregeneralización (Extraer conclusiones generales a partir de un solo evento negativo)',
        'filtro_mental': 'Filtro Mental (Enfocarse solo en lo negativo de una situación, ignorando lo positivo)',
        'descalificar_positivo': 'Descalificar lo Positivo (Rechazar experiencias positivas considerándolas irrelevantes o no merecidas)',
        'inferencia_arbitraria': 'Inferencia Arbitraria (Llegar a conclusiones negativas sin evidencia que las respalde)',
        'lectura_pensamiento': 'Lectura de Pensamiento (Asumir que sabemos lo que otros piensan, usualmente en sentido negativo)',
        'adivinacion_futuro': 'Adivinación del Futuro (Predecir que las cosas saldrán mal sin tener pruebas)',
        'magnificacion_minimizacion': 'Magnificación y Minimización (Exagerar los negativos y minimizar los positivos de una situación)',
        'catastrofismo': 'Catastrofismo (Anticipar el peor resultado posible, sin considerar alternativas)',
        'personalizacion': 'Personalización (Asumir responsabilidad por eventos externos sin justificación)',
        'culpabilidad': 'Culpabilidad (Culparse a uno mismo o a otros por eventos fuera de control)',
        'razonamiento_emocional': 'Razonamiento Emocional (Creer que lo que sentimos refleja la realidad objetiva)',
        'deberias': 'Los \'Deberías\' (Imponer reglas rígidas sobre cómo uno mismo u otros deben actuar)',
        'etiquetado': 'Etiquetado (Asignar etiquetas globales y negativas basándose en un comportamiento)',
        'falacia_control': 'Falacia de Control (Creer que se tiene control total sobre todo o que no se tiene ninguno)',
        'falacia_justicia': 'Falacia de Justicia (Valorar como injusto todo aquello que no coincide con nuestros deseos o expectativas)',
        'falacia_cambio': 'Falacia de Cambio (Creer que el bienestar de uno mismo depende exclusivamente de que otras personas cambien su comportamiento)',
        'tener_siempre_razon': 'Tener Siempre la Razón (Creer que es inaceptable estar equivocado y que la propia opinión debe prevalecer por encima de todo)'
    };
    return distortions[value] || value;
}

// Paginación
function renderPagination() {
    const paginationContainer = document.getElementById('pagination');
    if (!paginationContainer) {
        console.warn('Contenedor de paginación no encontrado');
        return;
    }

    paginationContainer.innerHTML = '';

    if (entries.length === 0) return;

    const totalPages = Math.ceil(entries.length / entriesPerPage);

    if (totalPages <= 1) return;

    // Botón anterior
    if (currentPage > 1) {
        const prevButton = document.createElement('button');
        prevButton.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevButton.onclick = () => {
            currentPage--;
            renderEntries();
            renderPagination();
        };
        paginationContainer.appendChild(prevButton);
    }

    // Números de página
    for (let i = 1; i <= totalPages; i++) {
        const pageButton = document.createElement('button');
        pageButton.textContent = i;
        pageButton.className = i === currentPage ? 'active' : '';
        pageButton.onclick = () => {
            currentPage = i;
            renderEntries();
            renderPagination();
        };
        paginationContainer.appendChild(pageButton);
    }

    // Botón siguiente
    if (currentPage < totalPages) {
        const nextButton = document.createElement('button');
        nextButton.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextButton.onclick = () => {
            currentPage++;
            renderEntries();
            renderPagination();
        };
        paginationContainer.appendChild(nextButton);
    }
}

// Eliminar entrada
function confirmDeleteEntry(entryId) {
    entryToDelete = entryId;
    showModal('confirmDeleteModal');
}

function deleteEntry(entryId) {
    try {
        const savedEntries = JSON.parse(localStorage.getItem('thoughtRecords')) || [];
        const updatedEntries = savedEntries.filter(entry => entry.id !== entryId);

        localStorage.setItem('thoughtRecords', JSON.stringify(updatedEntries));
        showToast('Registro eliminado correctamente', 'success');
        loadEntries();
    } catch (error) {
        console.error('Error al eliminar registro:', error);
        showToast('Error al eliminar el registro', 'error');
        return;
    }

    // Ajustar página actual si es necesario
    const totalPages = Math.ceil(updatedEntries.length / entriesPerPage);
    if (currentPage > totalPages && totalPages > 0) {
        currentPage = totalPages;
    }
    renderEntries();
    renderPagination();
}

// Funciones de PDF
function generatePDF(entries = null, isPreview = false) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;
    let yPosition = margin;

    // Información del encabezado
    const patientName = document.getElementById('patientNameInput').value || '[Nombre del consultante]';
    const psychologistName = document.getElementById('psychologistNameInput').value || '[Nombre del psicólogo]';
    const location = document.getElementById('locationInput').value || '[Lugar]';

    // Título principal
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('Registro de Pensamientos Disfuncionales', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;

    // Información del cliente
    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.text(`Consultante: ${patientName}`, margin, yPosition);
    yPosition += 8;
    doc.text(`Psicólogo: ${psychologistName}`, margin, yPosition);
    yPosition += 8;
    doc.text(`Lugar: ${location}`, margin, yPosition);
    yPosition += 8;
    doc.text(`Fecha de generación: ${new Date().toLocaleDateString('es-ES')}`, margin, yPosition);
    yPosition += 15;

    // Línea separadora
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    const entriesToProcess = entries || [getCurrentFormData()];

    entriesToProcess.forEach((entry, index) => {
        if (index > 0) {
            doc.addPage();
            yPosition = margin;
        }

        // Título del registro
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        const entryTitle = entries ? `Registro ${index + 1} - ${formatEntryDate(entry.date)}` : `Registro - ${formatEntryDate(entry.date)}`;
        doc.text(entryTitle, margin, yPosition);
        yPosition += 15;

        // Función para agregar sección
        function addSection(title, content, yPos) {
            if (yPos > pageHeight - 40) {
                doc.addPage();
                yPos = margin;
            }

            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.text(title, margin, yPos);
            yPos += 8;

            doc.setFont(undefined, 'normal');
            if (typeof content === 'object') {
                Object.entries(content).forEach(([key, value]) => {
                    if (value) {
                        const lines = doc.splitTextToSize(`${key}: ${value}`, pageWidth - 2 * margin);
                        lines.forEach(line => {
                            if (yPos > pageHeight - 20) {
                                doc.addPage();
                                yPos = margin;
                            }
                            doc.text(line, margin, yPos);
                            yPos += 6;
                        });
                        yPos += 2;
                    }
                });
            } else if (content) {
                const lines = doc.splitTextToSize(content, pageWidth - 2 * margin);
                lines.forEach(line => {
                    if (yPos > pageHeight - 20) {
                        doc.addPage();
                        yPos = margin;
                    }
                    doc.text(line, margin, yPos);
                    yPos += 6;
                });
            }

            return yPos + 8;
        }

        // Sección 1: Situación
        yPosition = addSection('1. SITUACIÓN', {
            'Dónde estaba': entry.where,
            'Qué estaba haciendo': entry.doing,
            'Qué pasó (hechos objetivos)': entry.what_happened
        }, yPosition);

        // Sección 2: Pensamientos automáticos
        const cognitiveDistortionText = entry.cognitive_distortion ? getCognitiveDistortionName(entry.cognitive_distortion) : '';
        yPosition = addSection('2. PENSAMIENTOS AUTOMÁTICOS', {
            'Pensamientos exactos': entry.automatic_thoughts,
            'Distorsión cognitiva': cognitiveDistortionText
        }, yPosition);

        // Sección 3: Emociones
        yPosition = addSection('3. EMOCIONES', {
            'Emoción principal': entry.emotion,
            'Intensidad': `${entry.intensity}/100`
        }, yPosition);

        // Sección 4: Respuesta racional
        yPosition = addSection('4. RESPUESTA RACIONAL', {
            'Evidencia a favor': entry.evidence_for,
            'Evidencia en contra': entry.evidence_against,
            'Qué le diría a un amigo': entry.friend_advice,
            'Pensamiento alternativo': entry.alternative_thought
        }, yPosition);

        // Sección 5: Resultado
        yPosition = addSection('5. RESULTADO', {
            'Emoción después del análisis': entry.reevaluated_emotion,
            'Nueva intensidad': `${entry.reevaluated_intensity}/100`,
            'Plan de acción': entry.action_plan
        }, yPosition);
    });

    if (isPreview) {
        const pdfBlob = doc.output('blob');
        const pdfUrl = URL.createObjectURL(pdfBlob);
        document.getElementById('pdfPreview').src = pdfUrl;
        showModal('pdfModal');
    } else {
        const fileName = entries ?
            `registros-pensamientos-${new Date().toISOString().split('T')[0]}.pdf` :
            `registro-pensamiento-${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(fileName);
    }
}

function getCurrentFormData() {
    return {
        id: Date.now(),
        date: document.getElementById('entryDate').value,
        where: document.getElementById('where').value,
        doing: document.getElementById('doing').value,
        what_happened: document.getElementById('what_happened').value,
        automatic_thoughts: document.getElementById('automatic_thoughts').value,
        cognitive_distortion: document.getElementById('cognitive_distortion').value,
        emotion: document.getElementById('emotion').value,
        intensity: document.getElementById('intensity').value,
        evidence_for: document.getElementById('evidence_for').value,
        evidence_against: document.getElementById('evidence_against').value,
        friend_advice: document.getElementById('friend_advice').value,
        alternative_thought: document.getElementById('alternative_thought').value,
        reevaluated_emotion: document.getElementById('reevaluated_emotion').value,
        reevaluated_intensity: document.getElementById('reevaluated_intensity').value,
        action_plan: document.getElementById('action_plan').value
    };
}



function previewSinglePDF(entryId) {
    const entry = entries.find(e => e.id === entryId);
    if (entry) {
        generatePDF([entry], true);
    }
}

function downloadSinglePDF(entryId) {
    const entry = entries.find(e => e.id === entryId);
    if (entry) {
        generatePDF([entry], false);
    }
}
// Funciones de UI - Modales y Notificaciones
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
    } else {
        console.warn(`Modal con ID '${modalId}' no encontrado`);
    }
}

function closeModal() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.classList.remove('show');
    });
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Funciones para limpiar datos
function confirmClearData() {
    showModal('confirmModal');
}

function clearData() {
    // Borrar registros de pensamientos
    localStorage.removeItem('thoughtRecords');
    entries = [];
    currentPage = 1;

    // Borrar datos personales
    localStorage.removeItem('patientName');
    localStorage.removeItem('psychologistName');
    localStorage.removeItem('location');

    // Limpiar campos en la interfaz
    document.getElementById('patientNameInput').value = '';
    document.getElementById('psychologistNameInput').value = '';
    document.getElementById('locationInput').value = '';

    renderEntries();
    renderPagination();
    showToast('Todos los datos han sido eliminados', 'success');
    closeModal();
}

// Cerrar modales al hacer clic fuera de ellos
document.addEventListener('click', function (event) {
    if (event.target.classList.contains('modal')) {
        closeModal();
    }
});

// Cerrar modales con la tecla Escape
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        closeModal();
    }
});

// Optimizaciones móviles
function initMobileOptimizations() {
    // Prevenir zoom al hacer focus en inputs en iOS
    if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
        const inputs = document.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('focus', function () {
                this.style.fontSize = '16px';
            });
        });
    }

    // Mejorar experiencia táctil
    const buttons = document.querySelectorAll('button');
    buttons.forEach(button => {
        button.addEventListener('touchstart', function () {
            this.style.transform = 'scale(0.98)';
        });

        button.addEventListener('touchend', function () {
            this.style.transform = 'scale(1)';
        });
    });

    // Optimizar modales para móviles
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.addEventListener('touchmove', function (e) {
            // Prevenir scroll del body cuando el modal está abierto
            if (this.classList.contains('show')) {
                e.preventDefault();
            }
        }, { passive: false });
    });

    // Mejorar experiencia de scroll en dispositivos táctiles
    if ('ontouchstart' in window) {
        document.body.style.webkitOverflowScrolling = 'touch';
    }
}

// Función para detectar si es dispositivo móvil
function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        window.innerWidth <= 768;
}

// Ajustar interfaz según el dispositivo
function adjustForDevice() {
    if (isMobileDevice()) {
        // Agregar clase para estilos específicos móviles
        document.body.classList.add('mobile-device');

        // Ajustar altura de textareas en móviles
        const textareas = document.querySelectorAll('textarea');
        textareas.forEach(textarea => {
            textarea.style.minHeight = '80px';
        });

        // Mejorar experiencia de los sliders en móviles
        const sliders = document.querySelectorAll('input[type="range"]');
        sliders.forEach(slider => {
            slider.addEventListener('touchstart', function () {
                this.style.height = '30px';
            });

            slider.addEventListener('touchend', function () {
                this.style.height = '';
            });
        });
    }
}

// Inicializar optimizaciones móviles cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function () {
    initMobileOptimizations();
    adjustForDevice();
    initCustomSelect();
});

// Reajustar cuando cambie la orientación
window.addEventListener('orientationchange', function () {
    setTimeout(adjustForDevice, 100);
});

// Funcionalidad para el dropdown personalizado de distorsiones cognitivas
function initCustomSelect() {
    const customSelect = document.getElementById('cognitive_distortion_custom');
    if (!customSelect) {
        console.warn('Custom select element not found');
        return;
    }

    const selectSelected = customSelect.querySelector('.select-selected');
    const selectItems = customSelect.querySelector('.select-items');
    const hiddenInput = document.getElementById('cognitive_distortion');

    if (!selectSelected || !selectItems || !hiddenInput) {
        console.warn('Custom select components not found');
        return;
    }

    // Toggle dropdown
    selectSelected.addEventListener('click', function (e) {
        e.stopPropagation();
        closeAllSelect(selectSelected);
        selectItems.classList.toggle('select-hide');
        selectSelected.classList.toggle('select-arrow-active');
    });

    // Handle option selection
    const options = selectItems.querySelectorAll('div');
    options.forEach(option => {
        option.addEventListener('click', function (e) {
            e.stopPropagation();

            const value = this.getAttribute('data-value');
            const text = this.innerHTML;

            // Update selected display
            selectSelected.innerHTML = text;

            // Update hidden input
            hiddenInput.value = value;

            // Remove previous selection
            options.forEach(opt => opt.classList.remove('same-as-selected'));

            // Mark current selection
            this.classList.add('same-as-selected');

            // Close dropdown
            selectItems.classList.add('select-hide');
            selectSelected.classList.remove('select-arrow-active');

            // Trigger change event for progress bar
            hiddenInput.dispatchEvent(new Event('change'));
        });
    });
}

// Close all select boxes except the current one
function closeAllSelect(elmnt) {
    const selectItems = document.querySelectorAll('.select-items');
    const selectSelected = document.querySelectorAll('.select-selected');

    selectItems.forEach((item, index) => {
        if (elmnt !== selectSelected[index]) {
            item.classList.add('select-hide');
            selectSelected[index].classList.remove('select-arrow-active');
        }
    });
}

// Close dropdown when clicking outside
document.addEventListener('click', closeAllSelect);