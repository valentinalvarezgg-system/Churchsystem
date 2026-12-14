// Términos de módulos sensibles (Finanzas y Oración).
// Fuente ÚNICA de los textos: los sirve GET /terminos/estado y el gate
// requireTerminos() compara la versión aceptada contra TERMINOS[modulo].version.
// Subir una versión nueva obliga a re-aceptar a cada iglesia.

export const TERMINOS = {
  finanzas: {
    version: '1.0',
    titulo: 'Términos del módulo de Finanzas',
    secciones: [
      {
        titulo: '1. Objeto y carácter opcional',
        parrafos: [
          'El módulo de Finanzas es una herramienta interna de registro para la administración de la iglesia. Es completamente opcional: la iglesia puede no utilizarlo, exportar sus registros y dejar de usarlo en cualquier momento sin afectar al resto de la plataforma.',
          'Al activar el módulo, el Pastor General acepta estos términos en representación de la iglesia y confirma que está facultado para obligarla en su gestión interna de datos financieros.',
        ],
      },
      {
        titulo: '2. Responsabilidad contable e impositiva de la iglesia',
        parrafos: [
          'Church System es solamente un registro. No es un sistema contable ni fiscal, no emite comprobantes fiscales (facturas, recibos con validez fiscal, ni constancias para organismos recaudadores) y no sustituye la asesoría de un contador público matriculado.',
          'La iglesia es la única responsable de cumplir sus obligaciones contables, impositivas, laborales y de cualquier otra índole en su jurisdicción, incluyendo la conservación de documentación respaldatoria fuera de la plataforma cuando la ley lo exija.',
        ],
      },
      {
        titulo: '3. Exactitud de los registros',
        parrafos: [
          'Quien registra movimientos debe hacerlo con datos veraces y completos. La plataforma conserva el registro tal como fue cargado; las correcciones se hacen editando el movimiento, y el borrado lógico conserva trazabilidad interna.',
          'Los montos se guardan en la moneda configurada de la iglesia. La plataforma no realiza conversión de moneda ni actualizaciones por inflación: si la iglesia opera en varias monedas, debe discriminarlo en la descripción de cada movimiento.',
        ],
      },
      {
        titulo: '4. Datos personales en descripciones',
        parrafos: [
          'Las descripciones son texto libre visible para los roles con acceso al módulo. No deben incluirse datos sensibles de terceros (documentos de identidad, datos bancarios, información de salud) salvo que exista consentimiento expreso de la persona y una finalidad pastoral legítima.',
          'Para ofrendas anónimas debe utilizarse la opción «Anónimo», que oculta el autor del registro a quienes consulten el módulo. La identidad del autor puede conservarse internamente a los fines de auditoría de la iglesia.',
        ],
      },
      {
        titulo: '5. Acceso, roles y auditoría',
        parrafos: [
          'El acceso a la interfaz del módulo está restringido a los roles Pastor General y Consolidación. El borrado de movimientos requiere rol Pastor General. Cada alta de movimiento queda registrada en la auditoría interna con usuario, fecha y detalle.',
          'La iglesia debe limitar las cuentas con acceso a personas de confianza, mantener contraseñas seguras y dar de baja los accesos de quienes ya no colaboran. Church System no es responsable del uso indebido derivado de credenciales compartidas por la iglesia.',
        ],
      },
      {
        titulo: '6. Conservación, exportación y eliminación',
        parrafos: [
          'Los registros se conservan mientras la cuenta de la iglesia esté activa. La iglesia puede exportar el detalle completo (Excel) en cualquier momento desde el propio módulo.',
          'Si la iglesia cierra su cuenta o solicita la baja de los datos, los registros financieros se eliminan de la plataforma conforme al proceso de baja vigente, sin perjuicio de los backups cifrados que se conservan por plazos técnicos limitados y luego se descartan.',
        ],
      },
      {
        titulo: '7. Sin garantía de adecuación fiscal',
        parrafos: [
          'La plataforma se provee «tal como está», sin garantía de que el registro sea suficiente o adecuado para fines contables, fiscales, auditorías externas o rendiciones ante terceros. La iglesia debe validar con su contador cualquier uso de estos datos fuera del ámbito interno.',
        ],
      },
      {
        titulo: '8. Actualizaciones de estos términos',
        parrafos: [
          'Si los términos cambian de versión, el módulo vuelve a bloquearse hasta que un Pastor General acepte la nueva versión. La aceptación queda registrada con iglesia, usuario, versión, fecha y dirección IP.',
        ],
      },
    ],
  },
  oracion: {
    version: '1.0',
    titulo: 'Términos del módulo de Oración',
    secciones: [
      {
        titulo: '1. Objeto y carácter opcional',
        parrafos: [
          'El módulo de Oración permite a los miembros de la iglesia publicar pedidos de oración y registrar apoyos («orando por esto») entre personas autorizadas de la propia iglesia. Es completamente opcional y puede dejar de usarse en cualquier momento.',
          'Al activar el módulo, el Pastor General acepta estos términos en representación de la iglesia y asume la responsabilidad pastoral sobre su moderación y uso.',
        ],
      },
      {
        titulo: '2. Datos personales sensibles y consentimiento',
        parrafos: [
          'Un pedido de oración puede contener datos personales sensibles (salud, situación familiar, económica o espiritual) de la persona que lo publica y, en ocasiones, de terceros nombrados en el texto.',
          'Solo deben publicarse pedidos propios o de terceros con su consentimiento expreso. No deben incluirse datos sensibles de otras personas —en especial de menores de edad— sin ese consentimiento. Ante la duda, el pedido debe cargarse en modo privado.',
        ],
      },
      {
        titulo: '3. Modo privado',
        parrafos: [
          'Los pedidos marcados como privados solo son visibles para su autor y para el rol Pastor General, tanto en la interfaz como en la API.',
          'El modo privado reduce la exposición dentro de la plataforma, pero no convierte el pedido en una comunicación confidencial: sigue almacenándose en los servidores de la plataforma y puede ser visible para administradores técnicos en el marco de soporte y seguridad.',
        ],
      },
      {
        titulo: '4. Acceso y moderación',
        parrafos: [
          'El módulo es visible para los roles habilitados de la iglesia. El autor puede cambiar el estado de su pedido (activa, en espera, respondida, archivada) y borrarlo; el Pastor General puede moderar cualquier pedido de su iglesia.',
          'La iglesia es responsable de moderar los contenidos, retirar pedidos inapropiados y responder ante reclamos de las personas mencionadas. Church System puede retirar contenidos ante denuncias fundadas y conforme a la ley aplicable.',
        ],
      },
      {
        titulo: '5. Naturaleza del servicio',
        parrafos: [
          '«Orando por esto» es un registro de intención y acompañamiento de la comunidad. La plataforma no garantiza ninguna respuesta, intervención ni resultado, ni sustituye el acompañamiento pastoral personal, la atención profesional de la salud, ni el asesoramiento psicológico, médico, legal o financiero.',
          'Ante situaciones de riesgo para personas (salud urgente, violencia, autolesión), el pedido de oración no reemplaza contactar de inmediato a los servicios de emergencia y profesionales correspondientes.',
        ],
      },
      {
        titulo: '6. Conservación y baja de datos',
        parrafos: [
          'Los pedidos se conservan mientras la cuenta esté activa o hasta que su autor o el Pastor General los borre. El borrado es lógico en la base (soft-delete) y los datos salen de los backups conforme a los plazos técnicos de rotación.',
          'Cualquier persona puede pedir a la iglesia la baja de un pedido que la mencione; la iglesia debe atender la solicitud sin demoras injustificadas.',
        ],
      },
      {
        titulo: '7. Actualizaciones de estos términos',
        parrafos: [
          'Si los términos cambian de versión, el módulo vuelve a bloquearse hasta que un Pastor General acepte la nueva versión. La aceptación queda registrada con iglesia, usuario, versión, fecha y dirección IP.',
        ],
      },
    ],
  },
}
