const DEFAULT_MESSAGE = 'Не вдалося завантажити серіали. Спробуйте оновити сторінку.'

interface ErrorMessageProps {
  message?: string
  onRetry?: () => void
}

export function ErrorMessage({ message = DEFAULT_MESSAGE, onRetry }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-md rounded-lg border border-red-200 bg-red-50 p-4 text-center text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
    >
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 cursor-pointer rounded-lg bg-red-700 px-3 py-2 text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:hover:bg-red-600 dark:focus-visible:outline-red-400"
        >
          Спробувати ще раз
        </button>
      )}
    </div>
  )
}
