export class ErrorHttp extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje)
  }
}

export const noEncontrado = (recurso: string) => new ErrorHttp(404, `${recurso} no existe o no tienes acceso`)
