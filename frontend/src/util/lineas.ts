// Funciones puras sobre las líneas del GTFS (F4C-1): nombre legible, color de texto e índice.
import type { LineaResumen } from '../api/cliente'

/** Gris para las líneas sin color en el GTFS (p. ej. un servicio especial del Metrobús). */
export const COLOR_SIN_DATO = '#6b7280'

/** Luminancia relativa de WCAG 2.x para un color #RRGGBB. */
function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5)
}

/** Razón de contraste de WCAG entre dos colores #RRGGBB (de 1 a 21). */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/**
 * Texto negro o blanco, el que dé más contraste sobre el fondo. Los colores oficiales van del
 * amarillo de la Línea 5 (#F9D616) al café de la 9 (#512826): ningún color de texto fijo
 * alcanza 4.5:1 con todos. Con L la luminancia del fondo, el contraste con negro es
 * (L + 0.05) / 0.05 y con blanco 1.05 / (L + 0.05); son iguales en L = √(1.05·0.05) − 0.05 ≈ 0.179.
 */
export function colorTexto(fondo: string): '#000000' | '#ffffff' {
  return luminancia(fondo) > 0.179 ? '#000000' : '#ffffff'
}

/** Número o letra que va dentro de la insignia: "L1" → "1"; otros nombres se dejan igual. */
export function numeroLinea(nombre: string): string {
  return /^L?(\d+|[A-Z])$/.exec(nombre)?.[1] ?? nombre
}

/** "2" → "Línea 2"; "L1" → "Línea 1"; los nombres que no son número o letra se dejan igual. */
export function nombreLinea(nombre: string): string {
  const m = /^L?(\d+|[A-Z])$/.exec(nombre)
  return m ? `Línea ${m[1]}` : nombre
}

/** Clave con la que una estación encuentra su línea: el número "4" existe en Metro y Metrobús. */
export function claveLinea(sistema: string, nombre: string): string {
  return `${sistema}:${nombre}`
}

export function indiceLineas(lineas: LineaResumen[]): Map<string, LineaResumen> {
  return new Map(lineas.map((l) => [claveLinea(l.sistema, l.nombre), l]))
}
