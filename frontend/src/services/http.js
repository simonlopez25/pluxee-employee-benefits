const TOKEN_KEY = 'pluxee_token'
export const USER_KEY = 'pluxee_user'
export const AUTH_EXPIRED_EVENT = 'pluxee:auth-expired'

function notifyAuthExpired(redirectTo) {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') {
        return
    }
    window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT, {detail: {redirectTo}}))
}

export function getToken() {
    return sessionStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
    sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
    sessionStorage.removeItem(TOKEN_KEY)
}

export function clearUser() {
    sessionStorage.removeItem(USER_KEY)
}

export class ApiError extends Error {
    constructor(code, message, status) {
        super(message)
        this.name = 'ApiError'
        this.code = code
        this.status = status
    }
}

export class AuthError extends ApiError {
    constructor(code, message, status, redirectTo = '/login') {
        super(code, message, status)
        this.name = 'AuthError'
        this.redirectTo = redirectTo
    }
}

function formatDetail(detail) {
    if (!Array.isArray(detail)) {
        return detail
    }
    return detail
        .map(({loc, msg}) => {
            const field = Array.isArray(loc) ? loc[loc.length - 1] : undefined
            return typeof field === 'string' && field !== 'body' ? `${field}: ${msg}` : msg
        })
        .join(', ')
}

function throwOnAuthFailure(response, body, path) {
    if (response.status === 401 && path !== '/login') {
        clearToken()
        clearUser()
        notifyAuthExpired('/login')
        throw new AuthError('session_expired', 'La sesión ha caducado. Vuelve a iniciar sesión', 401)
    }
    if (response.status === 403 && body?.error?.code === 'account_inactive' && path !== '/login') {
        clearToken()
        clearUser()
        notifyAuthExpired('/login')
        throw new AuthError(
            'account_inactive',
            'Tu cuenta está desactivada. Contacta con administración',
            403
        )
    }
}

function throwOnApiError(response, body) {
    if (!response.ok) {
        const error = body?.error
        const message = error?.message || formatDetail(body?.detail) || 'Error inesperado'
        throw new ApiError(error?.code || 'unknown_error', message, response.status)
    }
}

export async function request(path, options = {}) {
    const token = getToken()
    const headers = new Headers(options.headers || {})
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json')
    }
    if (token) {
        headers.set('Authorization', `Bearer ${token}`)
    }
    const response = await fetch(`/api${path}`, {
        ...options,
        headers,
    })
    const body = await response.json().catch(() => null)
    throwOnAuthFailure(response, body, path)
    throwOnApiError(response, body)
    return body
}

export async function requestBlob(path) {
    const token = getToken()
    const headers = new Headers()
    if (token) {
        headers.set('Authorization', `Bearer ${token}`)
    }
    const response = await fetch(`/api${path}`, {headers})
    if (!response.ok) {
        const body = await response.json().catch(() => null)
        throwOnAuthFailure(response, body, path)
        throwOnApiError(response, body)
    }
    return response.blob()
}

export function postJson(path, data) {
    return request(path, {
        method: 'POST',
        body: JSON.stringify(data),
    })
}

export function postForm(path, formData) {
    return request(path, {
        method: 'POST',
        body: formData,
    })
}

export function patchJson(path, data) {
    return request(path, {
        method: 'PATCH',
        body: JSON.stringify(data),
    })
}

export function putJson(path, data) {
    return request(path, {
        method: 'PUT',
        body: JSON.stringify(data),
    })
}
