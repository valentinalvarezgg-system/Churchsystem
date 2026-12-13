export const AUTH_I18N = {
  es: {
    login: {
      subtitle: 'Gestión Pastoral Inteligente',
      divider: 'o ingresá con email',
      password: 'Contraseña',
      submit: 'Iniciar sesión →',
      submitting: 'Ingresando...',
      noAccount: '¿No tenés cuenta?',
      signup: 'Crear cuenta',
      terms: 'Términos',
      privacy: 'Privacidad',
      ok: 'Sesión iniciada correctamente',
      invalid: 'Email o contraseña incorrectos. Si iPhone completó una clave guardada, revisá que coincida con este email.',
      authError: 'No pudimos completar la autenticación. Intentá nuevamente.',
      errors: {
        no_code: 'No se recibió autorización del proveedor. Intentá nuevamente.',
        no_token: 'El proveedor no devolvió token. Revisá la configuración OAuth del dominio e intentá nuevamente.',
        oauth_failed: 'No pudimos completar el acceso con Google. Intentá nuevamente o ingresá con email.',
        oauth_not_configured: 'Google OAuth no está configurado para este dominio.',
        oauth_not_registered_local: 'Esta cuenta de Google todavía no está registrada en esta computadora. Ingresá con email y contraseña, o pedí al administrador que cree tu cuenta.',
        apple_not_configured: 'Apple Sign-In todavía no está configurado para este dominio.',
        account_disabled: 'Cuenta desactivada. Contactá al administrador.',
        oauth_session_expired: 'La sesión OAuth expiró en el navegador. Volvé a tocar Google o Apple.',
      },
    },
    register: {
      signIn: 'Iniciar sesión',
      signup: 'Crear cuenta',
    },
  },
  pt: {
    login: {
      subtitle: 'Gestão Pastoral Inteligente',
      divider: 'ou entre com email',
      password: 'Senha',
      submit: 'Entrar →',
      submitting: 'Entrando...',
      noAccount: 'Ainda não tem conta?',
      signup: 'Criar conta',
      terms: 'Termos',
      privacy: 'Privacidade',
      ok: 'Sessão iniciada com sucesso',
      invalid: 'Email ou senha incorretos. Se o iPhone preencheu uma senha salva, confira se ela corresponde a este email.',
      authError: 'Não foi possível concluir a autenticação. Tente novamente.',
      errors: {
        no_code: 'A autorização do provedor não foi recebida. Tente novamente.',
        no_token: 'O provedor não devolveu token. Revise a configuração OAuth do domínio e tente novamente.',
        oauth_failed: 'Não foi possível concluir o acesso com Google. Tente novamente ou entre com email.',
        oauth_not_configured: 'Google OAuth não está configurado para este domínio.',
        oauth_not_registered_local: 'Esta conta do Google ainda não está registrada neste computador. Entre com email e senha, ou peça ao administrador para criar sua conta.',
        apple_not_configured: 'Apple Sign-In ainda não está configurado para este domínio.',
        account_disabled: 'Conta desativada. Fale com o administrador.',
        oauth_session_expired: 'A sessão OAuth expirou no navegador. Toque novamente em Google ou Apple.',
      },
    },
    register: {
      signIn: 'Entrar',
      signup: 'Criar conta',
    },
  },
  en: {
    login: {
      subtitle: 'Smart Pastoral Management',
      divider: 'or sign in with email',
      password: 'Password',
      submit: 'Sign in →',
      submitting: 'Signing in...',
      noAccount: 'No account yet?',
      signup: 'Create account',
      terms: 'Terms',
      privacy: 'Privacy',
      ok: 'Session started successfully',
      invalid: 'Email or password is incorrect. If iPhone filled a saved password, make sure it matches this email.',
      authError: 'We could not complete authentication. Please try again.',
      errors: {
        no_code: 'The provider did not return authorization. Please try again.',
        no_token: 'The provider did not return a token. Check the domain OAuth configuration and try again.',
        oauth_failed: 'We could not complete Google sign-in. Try again or sign in with email.',
        oauth_not_configured: 'Google OAuth is not configured for this domain.',
        oauth_not_registered_local: 'This Google account is not registered on this computer yet. Sign in with email and password, or ask the administrator to create your account.',
        apple_not_configured: 'Apple Sign-In is not configured for this domain yet.',
        account_disabled: 'Account disabled. Contact the administrator.',
        oauth_session_expired: 'The OAuth session expired in the browser. Tap Google or Apple again.',
      },
    },
    register: {
      signIn: 'Sign in',
      signup: 'Create account',
    },
  },
}

export function authCopy(lang = 'es') {
  const l = String(lang || 'es').slice(0, 2)
  return AUTH_I18N[l] || AUTH_I18N.es
}
