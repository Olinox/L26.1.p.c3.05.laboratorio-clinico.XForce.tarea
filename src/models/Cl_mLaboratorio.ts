import { Cl_mEstudio } from './Cl_mEstudio.js';
import { Cl_mExamen } from './Cl_mExamen.js';

export class Cl_mLaboratorio {
    private _estudios: Cl_mEstudio[] = [];

    constructor(estudios: Cl_mEstudio[] = []) {
        this._estudios = estudios;
    }

    public get estudios(): Cl_mEstudio[] {
        return this._estudios;
    }

    public set estudios(valores: Cl_mEstudio[]) {
        this._estudios = valores;
    }

    public buscarPorId(id: string): Cl_mEstudio | undefined {
        return this._estudios.find(e => e.id === id);
    }

    /**
     * REQUERIMIENTO 1: Contar cuántas veces se solicitó un estudio y acumular su ingreso financiero total.
     */
    public obtenerEstadisticasPorEstudio(idEstudio: string, examenes: Cl_mExamen[]): { solicitudes: number; ingresoTotal: number } {
        let solicitudes = 0;
        let ingresoTotal = 0;

        examenes.forEach(examen => {
            // Buscamos si este examen en particular contiene el estudio solicitado
            const estudioAsociado = examen.estudiosSolicitados.find(e => e.id === idEstudio);
            if (estudioAsociado) {
                solicitudes++;
                ingresoTotal += estudioAsociado.precio;
            }
        });

        return {
            solicitudes,
            ingresoTotal: parseFloat(ingresoTotal.toFixed(2)) // ***CORRECCIÓN
        };
    }

    /**
     * REQUERIMIENTO 2: Calcular el porcentaje de exámenes que ya han sido finalizados.
     */
    public obtenerPorcentajeExamenesFinalizados(examenes: Cl_mExamen[]): number {
        if (examenes.length === 0) return 0;

        const finalizados = examenes.filter(e => e.estado === 'Finalizado').length;
        const porcentaje = (finalizados / examenes.length) * 100;
                
        return parseFloat(porcentaje.toFixed(2)); // ***CORRECCION Retorna con máximo dos decimales
    }

    /**
     * REQUERIMIENTO 3: Calcular el promedio general de los valores numéricos ingresados para un estudio.
     */
    public calcularPromedioResultadoEstudio(idEstudio: string, examenes: Cl_mExamen[]): number {
        let sumaValores = 0;
        let contadorMuestras = 0;

        examenes.forEach(examen => {
            // Verificamos si el examen está finalizado y si tiene cargado un resultado para este estudio
            if (examen.estado === 'Finalizado' && examen.resultados && examen.resultados[idEstudio]) {
                const valorTexto = examen.resultados[idEstudio].trim();
                const valorNumerico = parseFloat(valorTexto);

                // Validamos que el resultado guardado por el bioanalista sea un número real válido
                if (!isNaN(valorNumerico)) {
                    sumaValores += valorNumerico;
                    contadorMuestras++;
                }
            }
        });

        if (contadorMuestras === 0) return 0;
        
        const promedio = sumaValores / contadorMuestras;
        return parseFloat(promedio.toFixed(2)); // ***CORRECCIÓN
    }

    /**
     * REQUERIMIENTO 4: Obtener los exámenes que llevan más de N días registrados.
     */
    public obtenerExamenesAntiguos(examenes: Cl_mExamen[], diasMinimos: number = 7): Cl_mExamen[] {
        const fechaLimite = new Date();
        fechaLimite.setDate(fechaLimite.getDate() - diasMinimos);

        return examenes
            .filter(examen => {
                if (!examen.fechaRegistro) return false;
                const fechaExamen = new Date(examen.fechaRegistro);
                return !Number.isNaN(fechaExamen.getTime()) && fechaExamen < fechaLimite;
            })
            .sort((a, b) => new Date(a.fechaRegistro).getTime() - new Date(b.fechaRegistro).getTime());
    }
}