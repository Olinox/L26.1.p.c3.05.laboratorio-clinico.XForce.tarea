import { Cl_mExamen } from '../models/Cl_mExamen.js';
import { Cl_mEstudio } from '../models/Cl_mEstudio.js';
import { Cl_mLaboratorio } from '../models/Cl_mLaboratorio.js';
import { Cl_sExamen } from '../services/Cl_sExamen.js';

export class Cl_cExamen {
    private servicio: Cl_sExamen;

    // 1. DATOS DE PRUEBA DUROS
    private datosDePruebaLocales: any[] = [
        {
            id: "hard_1",
            pacienteNombre: "Ana Gomez",
            pacienteCedula: "111",
            pacienteCelular: "0414-111-22-33",
            estudiosSolicitados: [
                { id: "1", nombre: "Glucosa", precio: 10, valorReferencia: "70-110 mg/dL" },
                { id: "2", nombre: "Hematología", precio: 15, valorReferencia: "4.5-5.9 M/µL" }
            ],
            resultados: { "1": "90" },
            totalCobrado: 25.00,
            fechaRegistro: "2026-06-12",
            estado: "Finalizado"
        },
        {
            id: "hard_2",
            pacienteNombre: "Luis Perez",
            pacienteCedula: "222",
            pacienteCelular: "0424-222-33-44",
            estudiosSolicitados: [
                { id: "1", nombre: "Glucosa", precio: 10, valorReferencia: "70-110 mg/dL" },
                { id: "3", nombre: "Colesterol", precio: 12, valorReferencia: "< 200 mg/dL" },
                { id: "5", nombre: "Triglicéridos", precio: 30, valorReferencia: "< 150 mg/dL" }
            ],
            resultados: {},
            totalCobrado: 52.00,
            fechaRegistro: "2026-06-06",
            estado: "Pendiente"
        },
        {
            id: "hard_3",
            pacienteNombre: "Carlos Ruiz",
            pacienteCedula: "333",
            pacienteCelular: "0416-333-44-55",
            estudiosSolicitados: [
                { id: "1", nombre: "Glucosa", precio: 10, valorReferencia: "70-110 mg/dL" },
                { id: "5", nombre: "Triglicéridos", precio: 30, valorReferencia: "< 150 mg/dL" }
            ],
            resultados: { "5": "240" },
            totalCobrado: 40.00,
            fechaRegistro: "2026-06-10",
            estado: "Finalizado"
        },
        {
            id: "hard_4",
            pacienteNombre: "Maria Silva",
            pacienteCedula: "444",
            pacienteCelular: "0426-444-55-66",
            estudiosSolicitados: [
                { id: "4", nombre: "Urea", precio: 12, valorReferencia: "15-45 mg/dL" }
            ],
            resultados: {},
            totalCobrado: 12.00,
            fechaRegistro: "2026-06-15",
            estado: "Pendiente"
        },
        {
            id: "hard_5",
            pacienteNombre: "Pedro Lopez",
            pacienteCedula: "555",
            pacienteCelular: "0412-555-66-77",
            estudiosSolicitados: [
                { id: "2", nombre: "Hematología", precio: 15, valorReferencia: "4.5-5.9 M/µL" },
                { id: "4", nombre: "Urea", precio: 12, valorReferencia: "15-45 mg/dL" }
            ],
            resultados: {},
            totalCobrado: 22.00,
            // Guardar la fecha de registro 
            fechaRegistro: "2026-06-15",
            estado: "Pendiente"
        }
    ];

    constructor() {
        this.servicio = new Cl_sExamen(); 
    }

    /**
     * Cálculo matemático directamente en el Modelo
     */
    public calcularMontoTotal(estudios: Cl_mEstudio[]): number {
        const modeloExamen = new Cl_mExamen('', '', '', [], 0);
        return modeloExamen.calcularMontoTotal(estudios);
    }

    /**
     * Registro directo en la nube (MockAPI)
     */
    public async registrarExamen(nombre: string, cedula: string, celular: string, estudios: Cl_mEstudio[]): Promise<void> {
        const total = this.calcularMontoTotal(estudios);
        const nuevoExamen = new Cl_mExamen(nombre, cedula, celular, estudios, total);

        const payload = {
            pacienteNombre: nuevoExamen.nombre,
            pacienteCedula: nuevoExamen.cedula,
            pacienteCelular: nuevoExamen.celular,
            estudiosSolicitados: nuevoExamen.estudiosSolicitados.map(e => ({
                id: e.id,
                codigo: e.codigo,
                nombre: e.nombre,
                precio: e.precio,
                valorReferencia: e.valorReferencia
            })),
            totalCobrado: nuevoExamen.totalCobrado,
            resultados: {},
            estado: 'Pendiente',
            // Guardar la fecha de registro en el payload
            fechaRegistro: nuevoExamen.fechaRegistro
        };

        await this.servicio.registrar(payload);
    }

    /**
     * MÉTODO HÍBRIDO: Consulta MockAPI y se inyecta los datos hardcodeados
     */
    public async obtenerTodosLosExamenes(): Promise<Cl_mExamen[]> {
        let datosFinales: any[] = [];

        try {
            const datosNube = await this.servicio.obtenerTodos();
            
            const nombresEnNube = datosNube.map((d: any) => d.pacienteNombre);
            const datosFaltantes = this.datosDePruebaLocales.filter(local => !nombresEnNube.includes(local.pacienteNombre));
            
            datosFinales = [...datosNube, ...datosFaltantes];
        } catch (error) {
            console.warn("MockAPI desconectado o sin internet. Cargando datos locales de respaldo...", error);
            datosFinales = this.datosDePruebaLocales;
        }

        return datosFinales.map((ex: any) => {
            const estudiosRaw = Array.isArray(ex.estudiosSolicitados) ? ex.estudiosSolicitados : [];
            const estudiosInstanciados = estudiosRaw.map((est: any) => 
                new Cl_mEstudio(est.nombre, Number(est.precio), est.valorReferencia, est.id, est.codigo)
            );
            
            const instExamen = new Cl_mExamen(
                ex.pacienteNombre || 'Paciente sin nombre', 
                ex.pacienteCedula || '0', 
                ex.pacienteCelular || '', 
                estudiosInstanciados, 
                Number(ex.totalCobrado) || 0, 
                ex.id
            );  
            // Asignar fechaRegistro si está presente en los datos
            if (ex.fechaRegistro) {
            instExamen.fechaRegistro = ex.fechaRegistro;
        }
            
            instExamen.resultados = ex.resultados || {};
            instExamen.estado = ex.estado || 'Pendiente';
           
            return instExamen;
        });
    }

    public async filtrarPorEstado(estado: 'Pendiente' | 'Finalizado'): Promise<Cl_mExamen[]> {
        const listaCompleta = await this.obtenerTodosLosExamenes();
        return listaCompleta.filter(ex => ex.estado === estado);
    }

    /**
     * Guarda resultados: Si es un elemento de MockAPI lo manda a la nube; si es local lo edita en memoria
     */
    public async guardarResultados(idExamen: string, resultados: Record<string, string>): Promise<void> {
        if (idExamen.startsWith('hard_')) {
            const local = this.datosDePruebaLocales.find(ex => ex.id === idExamen);
            if (local) local.resultados = resultados;
        } else {
            await this.servicio.actualizarResultados(idExamen, resultados);
        }
    }

    /**
     * Finaliza examen: Si es de MockAPI actualiza la API; si es local lo modifica en memoria
     */
    public async finalizarExamen(idExamen: string): Promise<void> {
        if (idExamen.startsWith('hard_')) {
            const local = this.datosDePruebaLocales.find(ex => ex.id === idExamen);
            if (local) local.estado = 'Finalizado';
        } else {
            await this.servicio.cambiarEstado(idExamen, 'Finalizado');
        }
    }

    /**
     * REQUERIMIENTO 1: Obtener solicitudes e ingresos totales de un estudio específico
     */
    public async obtenerEstadisticasEstudio(idEstudio: string): Promise<{ solicitudes: number; ingresoTotal: number }> {
        const examenes = await this.obtenerTodosLosExamenes();
        const laboratorioModel = new Cl_mLaboratorio();
        return laboratorioModel.obtenerEstadisticasPorEstudio(idEstudio, examenes);
    }

    /**
     * REQUERIMIENTO 2: Obtener el porcentaje general de exámenes finalizados
     */
    public async obtenerPorcentajeFinalizados(): Promise<number> {
        const examenes = await this.obtenerTodosLosExamenes();
        const laboratorioModel = new Cl_mLaboratorio();
        return laboratorioModel.obtenerPorcentajeExamenesFinalizados(examenes);
    }

    /**
     * REQUERIMIENTO 3: Calcular el promedio general de resultados numéricos de un estudio
     */
    public async obtenerPromedioEstudio(idEstudio: string): Promise<number> {
        const examenes = await this.obtenerTodosLosExamenes();
        const laboratorioModel = new Cl_mLaboratorio();
        return laboratorioModel.calcularPromedioResultadoEstudio(idEstudio, examenes);
    }

    public async obtenerExamenesAntiguos(diasMinimos: number = 7): Promise<Cl_mExamen[]> {
        const examenes = await this.obtenerTodosLosExamenes();
        const laboratorioModel = new Cl_mLaboratorio();
        return laboratorioModel.obtenerExamenesAntiguos(examenes, diasMinimos);
    }
}