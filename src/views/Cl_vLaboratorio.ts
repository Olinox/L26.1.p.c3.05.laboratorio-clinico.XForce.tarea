import { Cl_mEstudio } from '../models/Cl_mEstudio.js';
import { Cl_mExamen } from '../models/Cl_mExamen.js';
import { Cl_cLaboratorio } from '../controllers/Cl_cLaboratorio.js';
import { Cl_cExamen } from '../controllers/Cl_cExamen.js';

export class Cl_vLaboratorio {
    private cLaboratorio: Cl_cLaboratorio;
    private cExamen: Cl_cExamen;
    private listaEstudiosCargados: Cl_mEstudio[] = [];

    // Elementos del DOM originales
    private formOrden = document.getElementById('form-orden') as HTMLFormElement;
    private txtNombre = document.getElementById('txt-nombre') as HTMLInputElement;
    private txtCedula = document.getElementById('txt-cedula') as HTMLInputElement;
    private txtCelular = document.getElementById('txt-celular') as HTMLInputElement;
    private divChecklist = document.getElementById('contenedor-estudios-checklist') as HTMLDivElement;
    private lblTotal = document.getElementById('lbl-total') as HTMLSpanElement;
    private divListaFinalizados = document.getElementById('lista-finalizados') as HTMLDivElement;

    private modalEstudio = document.getElementById('modal-nuevo-estudio') as HTMLDivElement;
    private btnAbrirModalEstudio = document.getElementById('btn-abrir-modal-estudio') as HTMLButtonElement;
    private btnCerrarModalEstudio = document.getElementById('btn-cancelar-estudio') as HTMLButtonElement;
    private formNuevoEstudio = document.getElementById('form-nuevo-estudio') as HTMLFormElement;

    // NUEVOS ELEMENTOS DEL DOM PARA LOS REQUERIMIENTOS ESTADÍSTICOS
    private lblPorcentajeFinalizados = document.getElementById('lbl-porcentaje-finalizados') as HTMLSpanElement;
    private cmbEstudioEstadistica = document.getElementById('cmb-estudio-estadistica') as HTMLSelectElement;
    private lblEstudioSolicitudes = document.getElementById('lbl-estudio-solicitudes') as HTMLSpanElement;
    private lblEstudioIngresos = document.getElementById('lbl-estudio-ingresos') as HTMLSpanElement;
    private lblEstudioPromedio = document.getElementById('lbl-estudio-promedio') as HTMLSpanElement;
    private lblConteoAntiguos = document.getElementById('lbl-conteo-antiguos') as HTMLSpanElement;
    private lblDiasAntiguedadTexto = document.getElementById('lbl-dias-antiguedad-texto') as HTMLSpanElement;
    private cmbDiasAntiguedad = document.getElementById('cmb-dias-antiguedad') as HTMLSelectElement;
    private divReportesAntiguos = document.getElementById('lista-registros-antiguos') as HTMLDivElement;

    constructor() {
        this.cLaboratorio = new Cl_cLaboratorio();
        this.cExamen = new Cl_cExamen();
        
        this.inyectarEstilosClaros();
        this.inicializarEventos();
        this.cargarDatosIniciales();
    }

    private inicializarEventos(): void {
        // Evento para el envío del formulario de registro de orden
        this.formOrden.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.procesarRegistroOrden();
        });

        // Eventos para el control del modal de nuevos estudios
        this.btnAbrirModalEstudio.addEventListener('click', () => {
            this.modalEstudio.style.display = 'flex';
        });

        this.btnCerrarModalEstudio.addEventListener('click', () => {
            this.modalEstudio.style.display = 'none';
            this.formNuevoEstudio.reset();
        });

        this.formNuevoEstudio.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.procesarRegistroEstudio();
        });

        this.cmbEstudioEstadistica.addEventListener('change', async () => {
            await this.actualizarMetricasEstudioSeleccionado();
        });

        this.cmbDiasAntiguedad.addEventListener('change', async () => {
            this.lblDiasAntiguedadTexto.textContent = this.cmbDiasAntiguedad.value;
            await this.actualizarReporteRegistrosAntiguos();
        });
    }

    private async cargarDatosIniciales(): Promise<void> {
        try {
            this.listaEstudiosCargados = await this.cLaboratorio.obtenerTodos();
            this.renderizarChecklistEstudios(this.listaEstudiosCargados);
            this.poblarSelectorEstadistica(this.listaEstudiosCargados);

            await this.actualizarPanelExamenesYMetricas();
            await this.actualizarReporteRegistrosAntiguos();
        } catch (error) {
            console.error("Error al cargar la información inicial:", error);
        }
    }

    private renderizarChecklistEstudios(estudios: Cl_mEstudio[]): void {
        this.divChecklist.innerHTML = '';
        if (estudios.length === 0) {
            this.divChecklist.innerHTML = '<p style="color: #64748b; font-size: 13px; margin: 5px 0;">No hay estudios configurados en el sistema.</p>';
            return;
        }

        estudios.forEach(estudio => {
            const wrapper = document.createElement('div');
            wrapper.className = 'opcion-check';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = estudio.id || '';
            checkbox.className = 'chk-estudio-item';
            checkbox.dataset.precio = estudio.precio.toString();

            checkbox.addEventListener('change', () => this.recalcularMontoSeleccionado());

            const label = document.createElement('label');
            label.style.cursor = 'pointer';
            label.style.fontSize = '14px';
            label.innerHTML = `<strong>${estudio.codigo ? `[${estudio.codigo}] ` : ''}${estudio.nombre}</strong> — <span style="color: #0070f3; font-weight: 600;">$${estudio.precio.toFixed(2)}</span>`;
            
            label.addEventListener('click', () => {
                checkbox.checked = !checkbox.checked;
                this.recalcularMontoSeleccionado();
            });

            wrapper.appendChild(checkbox);
            wrapper.appendChild(label);
            this.divChecklist.appendChild(wrapper);
        });
    }

    private poblarSelectorEstadistica(estudios: Cl_mEstudio[]): void {
        this.cmbEstudioEstadistica.innerHTML = '<option value="">-- Seleccione un estudio --</option>';
        estudios.forEach(estudio => {
            const opcion = document.createElement('option');
            opcion.value = estudio.id || '';
            opcion.textContent = estudio.nombre;
            this.cmbEstudioEstadistica.appendChild(opcion);
        });
    }

    private recalcularMontoSeleccionado(): void {
        const checkboxes = this.divChecklist.querySelectorAll('.chk-estudio-item:checked');
        let acumulado = 0;
        checkboxes.forEach(chk => {
            acumulado += Number((chk as HTMLInputElement).dataset.precio || 0);
        });
        this.lblTotal.textContent = acumulado.toFixed(2);
    }

    private async procesarRegistroOrden(): Promise<void> {
        const checkboxes = this.divChecklist.querySelectorAll('.chk-estudio-item:checked');
        if (checkboxes.length === 0) {
            alert('Debe seleccionar al menos un estudio para registrar la orden.');
            return;
        }

        const estudiosSeleccionados: Cl_mEstudio[] = [];
        checkboxes.forEach(chk => {
            const id = (chk as HTMLInputElement).value;
            const encontrado = this.listaEstudiosCargados.find(e => e.id === id);
            if (encontrado) estudiosSeleccionados.push(encontrado);
        });

        await this.cExamen.registrarExamen(
            this.txtNombre.value.trim(),
            this.txtCedula.value.trim(),
            this.txtCelular.value.trim(),
            estudiosSeleccionados
        );

        alert('Orden médica registrada de forma exitosa en el sistema.');
        this.formOrden.reset();
        this.lblTotal.textContent = '0.00';
        
        await this.actualizarPanelExamenesYMetricas();
        await this.actualizarReporteRegistrosAntiguos();
    }

    private async procesarRegistroEstudio(): Promise<void> {
        const txtNombreEstudio = document.getElementById('txt-nuevo-estudio-nombre') as HTMLInputElement;
        const txtPrecioEstudio = document.getElementById('txt-nuevo-estudio-precio') as HTMLInputElement;
        const txtRefEstudio = document.getElementById('txt-nuevo-estudio-ref') as HTMLInputElement;

        await this.cLaboratorio.registrarNuevoEstudio(
            txtNombreEstudio.value.trim(),
            Number(txtPrecioEstudio.value),
            txtRefEstudio.value.trim()
        );

        alert('Estudio médico configurado y guardado en el catálogo.');
        this.modalEstudio.style.display = 'none';
        this.formNuevoEstudio.reset();
        
        await this.cargarDatosIniciales();
        await this.actualizarReporteRegistrosAntiguos();
    }

    /**
     * Carga y renderiza de forma integrada la lista de exámenes listos e indicadores de requerimientos
     */
    private async actualizarPanelExamenesYMetricas(): Promise<void> {
        // 1. Renderizar exámenes finalizados
        const finalizados = await this.cExamen.filtrarPorEstado('Finalizado');
        this.mostrarExamenesFinalizados(finalizados);

        // 2. REQUERIMIENTO 2: Calcular e inyectar el porcentaje de exámenes finalizados
        const porcentaje = await this.cExamen.obtenerPorcentajeFinalizados();
        this.lblPorcentajeFinalizados.textContent = porcentaje.toString();

        // 3. Forzar refresco de las estadísticas del estudio que está actualmente seleccionado (si lo hay)
        await this.actualizarMetricasEstudioSeleccionado();
    }

    /**
     * REQUERIMIENTOS 1 Y 3: Obtiene los valores del controlador y los pinta en los bloques correspondientes
     */
    private async actualizarMetricasEstudioSeleccionado(): Promise<void> {
        const idEstudio = this.cmbEstudioEstadistica.value;

        if (!idEstudio) {
            this.lblEstudioSolicitudes.textContent = '0';
            this.lblEstudioIngresos.textContent = '0.00';
            this.lblEstudioPromedio.textContent = '0.00';
            return;
        }

        const [estadisticas, promedio] = await Promise.all([
            this.cExamen.obtenerEstadisticasEstudio(idEstudio),
            this.cExamen.obtenerPromedioEstudio(idEstudio)
        ]);

        this.lblEstudioSolicitudes.textContent = estadisticas.solicitudes.toString();
        this.lblEstudioIngresos.textContent = estadisticas.ingresoTotal.toFixed(2);
        this.lblEstudioPromedio.textContent = promedio.toFixed(2);
    }

    private async actualizarReporteRegistrosAntiguos(): Promise<void> {
        try {
            const diasMinimos = Number(this.cmbDiasAntiguedad?.value || '7');
            const registrosAntiguos = await this.cExamen.obtenerExamenesAntiguos(diasMinimos);
            this.lblConteoAntiguos.textContent = registrosAntiguos.length.toString();
            this.renderizarRegistrosAntiguos(registrosAntiguos);
        } catch (error) {
            console.error('Error al cargar el reporte de registros antiguos:', error);
            this.lblConteoAntiguos.textContent = '0';
            this.divReportesAntiguos.innerHTML = '<p style="color: #ff4d4d;">No se pudo cargar el reporte de registros antiguos.</p>';
        }
    }

    private renderizarRegistrosAntiguos(examenes: Cl_mExamen[]): void {
        this.divReportesAntiguos.innerHTML = '';

        if (examenes.length === 0) {
            this.divReportesAntiguos.innerHTML = '<p style="color: var(--texto-secundario); font-style: italic; margin: 8px 0;">No existen registros con más de una semana en el sistema.</p>';
            return;
        }

        examenes.forEach(examen => {
            const fechaFormateada = examen.fechaRegistro ? examen.fechaRegistro.split('-').reverse().join('/') : 'Sin fecha';
            const diasAntiguos = this.calcularDiasDesdeFecha(examen.fechaRegistro);

            const tarjeta = document.createElement('div');
            tarjeta.className = 'tarjeta-metrica-global';
            tarjeta.style.flexDirection = 'column';
            tarjeta.style.alignItems = 'flex-start';
            tarjeta.style.gap = '8px';
            tarjeta.style.padding = '14px';
            tarjeta.style.marginBottom = '10px';

            tarjeta.innerHTML = `
                <div style="display: flex; justify-content: space-between; width: 100%; gap: 10px; align-items: baseline;">
                    <strong style="font-size: 14px;">${examen.nombre} — C.I: ${examen.cedula}</strong>
                    <span style="font-size: 12px; color: var(--texto-secundario);">${diasAntiguos} días en el sistema</span>
                </div>
                <div style="font-size: 12px; color: var(--texto-secundario);">Registrado: ${fechaFormateada} · Estado: ${examen.estado}</div>
                <div style="font-size: 13px; color: var(--texto);">Estudios: ${examen.estudiosSolicitados.map(est => est.nombre).join(', ')}</div>
            `;

            this.divReportesAntiguos.appendChild(tarjeta);
        });
    }

    private calcularDiasDesdeFecha(fechaRegistro: string): number {
        if (!fechaRegistro) return 0;
        const fecha = new Date(fechaRegistro);
        if (Number.isNaN(fecha.getTime())) return 0;
        const hoy = new Date();
        const diferencia = hoy.getTime() - fecha.getTime();
        return Math.floor(diferencia / (1000 * 60 * 60 * 24));
    }

   // En Cl_vLaboratorio.ts -> Método que renderiza los exámenes finalizados

private mostrarExamenesFinalizados(examenes: Cl_mExamen[]): void {
    const contenedor = document.getElementById("lista-finalizados");
    if (!contenedor) return;

    contenedor.innerHTML = ""; // Limpiamos la lista

    const finalizados = examenes.filter(ex => ex.estado === "Finalizado");

    if (finalizados.length === 0) {
        contenedor.innerHTML = `<p style="color: var(--texto-secundario); font-style: italic;">No hay exámenes listos para impresión.</p>`;
        return;
    }

    finalizados.forEach(ex => {
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta-metrica-global"; // O la clase CSS que uses para las filas de listados
        tarjeta.style.flexDirection = "column";
        tarjeta.style.alignItems = "flex-start";
        tarjeta.style.gap = "8px";
        tarjeta.style.backgroundColor = "#ffffff";
        tarjeta.style.border = "1px solid var(--borde)";
        tarjeta.style.padding = "15px";
        tarjeta.style.borderRadius = "6px";
        tarjeta.style.marginBottom = "10px";

        // Formateamos la fecha si deseas un aspecto más limpio (Ej: 2026-06-23 a DD/MM/YYYY)
        const fechaFormateada = ex.fechaRegistro ? ex.fechaRegistro.split('-').reverse().join('/') : 'Sin fecha';

        tarjeta.innerHTML = `
            <div style="display: flex; justify-content: space-between; width: 100%; border-bottom: 1px dashed var(--borde); padding-bottom: 6px;">
                <div>
                    <strong style="font-size: 15px;">${ex.nombre}</strong>
                    <span style="font-size: 12px; color: var(--texto-secundario); margin-left: 10px;">C.I: ${ex.cedula}</span>
                </div>
                <!-- NUEVO: Etiqueta de la Fecha de Registro -->
                <span style="font-size: 12px; background-color: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-weight: 600; color: var(--texto);">
                    📅 Registrado: ${fechaFormateada}
                </span>
            </div>
            <div style="font-size: 13px; margin-top: 4px; width: 100%;">
                <span style="font-weight: 600; color: var(--texto-secundario);">Estudios realizados:</span>
                <ul style="margin: 4px 0; padding-left: 20px; color: var(--texto);">
                    ${ex.estudiosSolicitados.map(est => `
                        <li>${est.nombre} — <strong>Resultado:</strong> ${est.id ? (ex.resultados[est.id] || 'N/A') : 'N/A'} <span style="font-size:11px; color:var(--texto-secundario);">(${est.valorReferencia})</span></li>
                    `).join('')}
                </ul>
            </div>
            <div style="display: flex; justify-content: space-between; width: 100%; align-items: center; margin-top: 5px; padding-top: 5px; border-top: 1px dashed var(--borde);">
                <span style="font-weight: bold; color: var(--acento-verde);">Monto Cobrado: $${ex.totalCobrado.toFixed(2)}</span>
                <button type="button" class="btn-accion-secundaria btn-imprimir-reporte" data-id="${ex.id}" style="padding: 4px 10px; font-size: 12px;">
                    🖨️ Imprimir Resultados
                </button>
            </div>
        `;

        contenedor.appendChild(tarjeta);
    });

    // Aquí re-asocias tus eventos correspondientes para el botón de imprimir...
    this.asignarEventosImpresion(); 
}

    private asignarEventosImpresion(): void {
        const botonesImprimir = document.querySelectorAll<HTMLButtonElement>('.btn-imprimir-reporte');
        botonesImprimir.forEach(boton => {
            boton.addEventListener('click', async () => {
                const idExamen = boton.dataset.id;
                if (!idExamen) return;

                const examenes = await this.cExamen.obtenerTodosLosExamenes();
                const examen = examenes.find(item => item.id === idExamen);
                if (!examen) {
                    alert('No se encontró el examen para imprimir.');
                    return;
                }

                window.print();
            });
        });
    }

    private enviarResultadosWhatsApp(examen: Cl_mExamen): void {
        let detalleEstudios = '';
        examen.estudiosSolicitados.forEach(est => {
            const valor = examen.resultados[est.id || ''] || 'N/A';
            detalleEstudios += `* 🔬 ${est.nombre}:* ${valor} (Ref: ${est.valorReferencia})\n`;
        });

        const mensaje = `📌 *LABORATORIO CLÍNICO - REPORTE DE RESULTADOS*\n\n` +
                        `Estimado(a) *${examen.nombre}*,\n` +
                        `C.I: ${examen.cedula}\n\n` +
                        `A continuación se adjuntan los resultados correspondientes a su orden médica:\n\n` +
                        `${detalleEstudios}\n` +
                        `✓ _Resultados validados electrónicamente._`;

        const textoCodificado = encodeURIComponent(mensaje);
        const urlFinal = `https://wa.me/${examen.celular}?text=${textoCodificado}`;
        
        const enlaceTemporal = document.createElement('a');
        enlaceTemporal.href = urlFinal;
        enlaceTemporal.target = '_blank';
        enlaceTemporal.rel = 'noopener noreferrer'; 
        enlaceTemporal.click();
    }

    private inyectarEstilosClaros(): void {
        const style = document.createElement('style');
        style.innerHTML = `
            body { background-color: #f4f6f9 !important; color: #1e293b !important; }
            .tarjeta-estudio { background-color: #ffffff !important; border: 1px solid #cbd5e1 !important; color: #1e293b !important; padding: 12px; margin-bottom: 8px; border-radius: 6px; }
            .tarjeta-finalizado { background-color: #ffffff !important; border: 1px solid #cbd5e1 !important; padding: 15px; margin-bottom: 12px; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
            input[type="text"], input[type="number"], select { background-color: #ffffff !important; border: 1px solid #cbd5e1 !important; color: #1e293b !important; }
        `;
        document.head.appendChild(style);
    }
}