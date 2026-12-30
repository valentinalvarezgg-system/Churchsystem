// Compatibilidad: los .jsx legacy importan api.js; una sola copia del cliente
// (token en memoria y bootSession compartidos) vive en api.ts.
export * from './api.ts'
