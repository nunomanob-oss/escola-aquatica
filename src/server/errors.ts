// Erros que podem ser mostrados ao utilizador (permissões, validação).
// Qualquer outro erro (ex.: da base de dados) fica só no registo do servidor e o
// browser recebe uma mensagem genérica, sem SQL nem detalhes internos.
export class UserError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserError'
  }
}

export const GENERIC_ERROR = 'Ocorreu um erro no servidor. Tenta outra vez dentro de momentos.'

export async function safely<T>(label: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if (error instanceof UserError) throw error
    console.error(`[${label}]`, error)
    throw new Error(GENERIC_ERROR)
  }
}
