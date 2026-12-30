// Multijurisdictional Terms for Church System S.A.S.
// Source ÚNICA: este objeto SERVE para:
//   - backend middleware requireTerminos(modulo)
//   - frontend Terminos.jsx rendering
//   - checkboxRegistro en utils/legal.js
// Cada modulo ('finanzas', 'oracion') tiene versiones por jurisdicción.
// El sistema selecciona la versión correcta según la iglesia configuración regional.
// 
// JURISDICTION KEYS:
//   - 'ar' : República Argentina (default, para compatibilidad)
//   - 'us' : Estados Unidos (todos los estados)
//   - 'eu' : Unión Europea (GDPR, ePrivacy)
//   - 'la' : Latinoamérica (modelo regional harmonizado)

// Estrructura por modulo:
//   TERMINOS[modulo][jurisdiccion] = {
//     version: 'x.y',
//     titulo: string,
//     secciones: [
//       { titulo, parrafos }
//     ],
//     responsabilidades: { /* campos opcionales para shifting de liability */ },
//     leyAplicable: string
//   }

// NOTA: Los parrafos usan lenguaje diseñado para desplazar la responsabilidad
// total al usuario/iglesia, mientras protege a Church System S.A.S. como proveedor
// de tecnología de gestión administrativa. Ver cláusulas "Sin garantía", "Responsabilidad
// del usuario", "Exención de daños indirectos" en cada sección.

export const TERMINOS = {
  // ── FINANZAS ──────────────────────────────────────────────────────────────
  finanzas: {
    // ── Versión Argentina (default) ─────────────────────────────────────────
    ar: {
      version: '2.1',
      titulo: 'Términos del módulo de Finanzas — República Argentina',
      secciones: [
        // 1. Identificación
        {
          titulo: '1. Identificación del proveedor',
          parrafos: [
            'Church System S.A.S. es una empresa tecnológica registrada en la República Argentina, CUIT N° [CUIT], con domicilio en [Domicilio]. La plataforma Church System es un software de gestión administrativa para iglesias, comunidades cristianas y organizaciones sin fines de lucro.',
            'Contacto legal: legal@churchsystem.com.ar. La plataforma no opera como iglesia, autoridad religiosa, entidad financiera, contador público ni asesor legal. ',
          ],
        },
        // 2. Aceptación
        {
          titulo: '2. Aceptación',
          parrafos: [
            'Al registrarse, crear una cuenta o utilizar Church System, el usuario (en adelante "Usuario") acepta estos Términos junto con la Política de Privacidad y la Política de Cookies. Quien utiliza Church System en nombre de una organización declara tener facultades suficientes para obligar a la misma y asumir la responsabilidad aquí contemplada.',
            'El consentimiento se considera prestado al completar el registro y hacer clic en "Aceptar". El no aceptar estos Términos implica el uso no autorizado de la plataforma y dará lugar a la cancelación de la cuenta sin previo aviso.',
          ],
        },
        // 3. Naturaleza del servicio
        {
          titulo: '3. Naturaleza del servicio',
          parrafos: [
            'Church System es un proveedor tecnológico de software de gestión administrativa. No es una iglesia, autoridad religiosa, organismo fiscal, asesor legal, contador público ni responsable de decisiones institucionales de las organizaciones usuarias. El servicio puede incluir: gestión de personas y contactos; grupos, ministerios y áreas; asistencia, reportes y estadísticas; roles y permisos; mensajes y notificaciones; exportación de datos; funcionalidades beta o experimentales.',
            'El Usuario comprende y acepta que Church System provee herramientas de apoyo administrativo y que toda decisión empresarial, pastoral, financiera o operativa debe ser tomada por la organización usuaria por su propia cuenta y riesgo.',
          ],
        },
        // 4. Responsabilidad sobre los datos
        {
          titulo: '4. Responsabilidad sobre los datos',
          parrafos: [
            'La organización usuaria es responsable por los datos que cargue en Church System. Debe verificar que cuenta con base legal, consentimiento o autorización suficiente para registrar, consultar, modificar, compartir, exportar o eliminar información personal o financiera. Church System no controla preventivamente el contenido cargado por cada organización y no verifica la veracidad, legalidad o procedencia de los datos.',
            'La iglesia u organización usuaria es la única responsable de garantizar el cumplimiento de todas las leyes aplicables a sus datos, incluyendo pero no limitándose a leyes de protección de datos, leyes financieras, leyes laborales y cualquier otra normativa sectorial vigente en su jurisdicción.',
          ],
        },
        // 5. Datos sensibles y menores de edad
        {
          titulo: '5. Datos sensibles y menores de edad',
          parrafos: [
            'Dado que la plataforma es para comunidades religiosas, ciertos datos pueden revelar creencias o participación comunitaria. La organización debe tratarlos con especial cuidado. Para datos de menores, es obligatorio contar con autorización suficiente de padres, tutores o representantes legales.',
            'Quien pubblica datos de terceros (incluyendo menores) declara tener el consentimiento necesario o actuar en representación legal de tales terceros. Church System no verifica la edad ni el consentimiento de los datos cargados.',
          ],
        },
        // 6. Conductas prohibidas
        {
          titulo: '6. Conductas prohibidas',
          parrafos: [
            'Queda prohibido al Usuario:',
            '● Actos ilegales, fraudulentos o discriminatorios en la carga o gestión de datos;',
            '● Cargar datos obtenidos sin autorización del titular o en violación a la normativa aplicable;',
            '● Enviar spam o comunicaciones no autorizadas a través de la plataforma;',
            '● Vender o comercializar bases de datos o cualquier información extraída de Church System sin autorización escrita;',
            '● Ingeniería inversa, reverse engineering o intentos de acceso no autorizado al sistema;',
            '● Compartir credenciales de acceso o crear cuentas falsas o fraudulentas;',
            '● Usar la plataforma para fines ajenos a la gestión comunitaria, administrativa o financiera de la iglesia u organización.',
            'El incumplimiento de estas prohibiciones dará lugar a la rescisión inmediata de la cuenta, sin reembolso de pagos ya realizados, y Church System podrá reclamar daños y perjuicios por incumplimiento contractual.',
          ],
        },
        // 7. Planes, precios y pagos
        {
          titulo: '7. Planes, precios y pagos',
          parrafos: [
            'Church System ofrece un plan Free y planes pagos con distintas funcionalidades. Los precios mensuales vigentes, la moneda y los medios de pago se informan en el registro y en el panel de facturación según el país. Las iglesias nuevas cuentan con 30 días de prueba gratuita sin tarjeta de crédito.',
            'Al finalizar el período de prueba sin un pago confirmado, o al vencer una suscripción impaga, se desactivan las funcionalidades pagas y la cuenta pasa al plan Free con sus límites, sin eliminar los datos cargados.',
            'Los pagos se procesan mediante MercadoPago, PayPal, Stripe o transferencia bancaria. Church System no almacena datos de tarjetas de crédito/débito; los datos de pago son gestionados por los pasarelas de pago integradas.',
            'El titular puede bajar al plan Free en cualquier momento desde Configuración → Facturación ("Bajar a Free"); la baja se aplica de inmediato en la plataforma.',
            'Si existía un cobro recurrente activo en MercadoPago o PayPal, la cancelación de la renovación debe solicitarse a legal@churchsystem.com.ar. No hay reembolsos proporcionales por cancelaciones medio mes.',
          ],
        },
        // 8. Disponibilidad y mantenimiento
        {
          titulo: '8. Disponibilidad y mantenimiento',
          parrafos: [
            'Church System procurará mantener el servicio operativo pero no garantiza disponibilidad ininterrumpida. El servicio puede verse afectado por mantenimiento, actualizaciones o factores externos fuera de su control razonable (incluyendo pero no limitándose a fallos de conectividad, catastrofes naturales, ataques DDoS, coerciones legales).',
            'Church System no será responsable por pérdidas derivadas de interrupciones del servicio, fallos de terceros o fuerza mayor. Las notificaciones de mantenimiento programado se publicarán con al menos 48 horas de antelación cuando sea posible.',
          ],
        },
        // 9. Beta y funciones experimentales
        {
          titulo: '9. Beta y funciones experimentales',
          parrafos: [
            'Advertencia Aviso Beta: Esta plataforma está en etapa beta. Algunas funciones pueden cambiar, fallar o no estar disponibles en cualquier momento. Church System no garantiza la disponibilidad, continuidad o funcionamiento de cualquier característica beta.',
            'No use Church System como único respaldo de información crítica. Los datos deben respaldarse en sistemas locales independientes. La plataforma beta es solo para fines de prueba y retroalimentación.',
          ],
        },
        // 10. Limitación de responsabilidad
        {
          titulo: '10. Limitación de responsabilidad',
          parrafos: [
            'Church System no será responsable por:',
            '● Decisiones de la organización usuaria basadas en la información, datos o reportes obtenidos a través de la plataforma;',
            '● Datos cargados sin autorización del titular o en violación a la normativa aplicable;',
            '● Pérdida de datos sin respaldo propio por parte de la organización usuaria;',
            '● Uso de credenciales comprometidas o compartidas por personal de la iglesia;',
            '● Interrupciones de terceros (proveedores de pago, servidores, conectividad de red);',
            '● Daños indirectos, incidentales, consecuenciales o punitivos de cualquier tipo, bajo alguna teoría de responsabilidad seja contrato, agravio (incluyendo negligencia) u otro;',
            '● Costos derivados de la recuperación de datos, pérdida de ingresos o interrupción del negocio.',
            'La responsabilidad total agregada de Church System por cualquier reclamo derivado de estos Términos no excederá el monto total de las tarifas pagas por el Usuario en los doce (12) meses inmediatamente anteriores al evento que dio origen al reclamo.',
            'Algunas jurisdicciones no permiten la exclusión de garantías o la limitación de responsabilidad en ciertos casos. En dichos casos, la responsabilidad se limitará en la medida máxima permitida por la ley aplicable.',
          ],
        },
        // 11. Baja y eliminación
        {
          titulo: '11. Baja y eliminación',
          parrafos: [
            'Bajar al plan Free desde Configuración → Facturación no elimina los datos: solo limita las funcionalidades y los límites de la cuenta. Los datos permanecerán en la base de datos bajo el plan Free con sus límites aplicables.',
            'La cuenta puede eliminarse desde Mi Perfil → Eliminar mi cuenta (con confirmación de contraseña) o escribiendo a legal@churchsystem.com.ar. La cuenta se desactivará de inmediato y los datos personales se eliminarán dentro de los 30 (treinta) días calendario. Los respaldos técnicos (backups) se conservarán 14 (catorce) días y luego se borrarán definitivamente; algunos registros técnicos y logs de auditoría pueden conservarse por obligaciones legales y regulatorias hasta por 365 (trescientos sesenta y cinco) días.',
            'La iglesia u organización usuaria reconoce que la eliminación de datos de la plataforma no elimina copia de seguridad existentes en servidores de respaldo hasta su ciclo de rotación programado.',
            'Church System no será responsable por la pérdida de datos que no haya respaldado el usuario en sistemas propios prior a solicitar la baja de cuenta.',
          ],
        },
        // 12. Ley aplicable
        {
          titulo: '12. Ley aplicable',
          parrafos: [
            'Estos Términos se rigen por las leyes de la República Argentina. Cualquier controversia, diferencia o reclamación derivada de o relacionada con estos Términos, su existencia, validez, interpretación, ejecución, incumplimiento o terminación, será sometida a la jurisdicción exclusiva de los tribunales competentes en la Ciudad de Buenos Aires, Argentina, renunciando las partes a cualquier otro fuero o jurisdicción que pudiera corresponderles.',
            'Si el Usuario accede a Church System desde fuera de la República Argentina, también se aplican las leyes locales del país de residencia del Usuario en lo que no sea contrario a las disposiciones inderogables de la ley argentina. No obstante, los arbitrios de jurisdicción y las cláusulas de resolución de controversias aquí contenidas permanecerán en pleno efecto.',
          ],
        },
      ],
    },

    // ── Versión Estados Unidos ────────────────────────────────────────────────
    us: {
      version: '2.1',
      titulo: 'Terms of Use — Church System (United States)',
      secciones: [
        // 1. Identification
        {
          titulo: '1. Identification of Provider',
          parrafos: [
            'Church System S.A.S. is a technology company registered in the Republic of Argentina, CUIT N° [CUIT], with its principal office at [Address]. The Church System platform is administrative management software for churches, Christian communities and nonprofit organizations.',
            'Legal contact: legal@churchsystem.com.ar. The platform does not operate as a church, religious authority, financial entity, public accountant or legal advisor.',
          ],
        },
        // 2. Acceptance
        {
          titulo: '2. Acceptance',
          parrafos: [
            'By registering, creating an account or using Church System, the User (hereinafter "User") accepts these Terms along with the Privacy Policy and the Cookies Policy. Using Church System on behalf of an organization declares that the User has sufficient authority to obligate the same and assume responsibility hereunder.',
            'Consent is deemed given upon completion of registration and clicking "Accept". Failure to accept these Terms constitutes unauthorized use of the platform and will result in account cancellation without prior notice.',
          ],
        },
        // 3. Nature of service
        {
          titulo: '3. Nature of Service',
          parrafos: [
            'Church System is a technology provider of administrative management software. It is not a church, religious authority, financial advisor, public accountant or legal advisor for organizational decisions. The service may include: management of people and contacts; groups, ministries and areas; attendance, reports and statistics; roles and permissions; messages and notifications; data export; beta or experimental features.',
            'User acknowledges and agrees that Church System provides administrative support tools and that all business, pastoral, financial or operational decisions must be taken by the user organization at its own account and risk.',
          ],
        },
        // 4. Responsibility over data
        {
          titulo: '4. Responsibility Over Data',
          parrafos: [
            'The user organization is responsible for the data it loads into Church System. It must verify that it has legal basis, consent or sufficient authorization to register, view, modify, share, export or delete personal or financial information. Church System does not pre-control the content loaded by each organization and does not verify the truthfulness, legality or origin of the data.',
            'The user organization is solely responsible for ensuring compliance with all applicable laws to its data, including but not limited to data protection laws, financial laws, labor laws and any other sector-specific regulations in force in its jurisdiction.',
          ],
        },
        // 5. Sensitive data and minors
        {
          titulo: '5. Sensitive Data and Minors',
          parrafos: [
            'Since the platform is for religious communities, certain data may reveal beliefs or community participation. The organization must treat them with special care. For minors\' data, parental guardian legal authorization is obligatory.',
            'Who publishes third-party data (including minors) declares having the necessary consent or acting as legal representative thereof. Church System does not verify the age or consent of the data loaded.',
          ],
        },
        // 6. Prohibited conduct
        {
          titulo: '6. Prohibited Conduct',
          parrafos: [
            'The following are prohibited to the User:',
            '● Illegal, fraudulent or discriminatory acts in the loading or management of data;',
            '● Loading data obtained without the titular\'s authorization or in violation of applicable law;',
            '● Sending spam or unauthorized communications through the platform;',
            '● Selling or marketing databases or any information extracted from Church System without written authorization;',
            '● Reverse engineering, reverse engineering or attempts at unauthorized access to the system;',
            '● Sharing access credentials or creating false or fraudulent accounts;',
            '● Using the platform for purposes foreign to the administrative, financial or pastoral management of the church or organization.',
            'Violation of these prohibitions will result in immediate rescission of the account, without refund of fees already paid, and Church System may claim damages for breach of contract.',
          ],
        },
        // 7. Plans, prices and payments
        {
          titulo: '7. Plans, Prices and Payments',
          parrafos: [
            'Church System offers a Free plan and paid plans with different functionalities. Monthly vigente prices, currency and payment methods are informed at registration and in the billing panel according to the country. New churches benefit from a 30-day free trial without a credit card.',
            'Upon expiration of the free trial period without a confirmed payment, or upon an unpaid subscription expiring, paid features are deactivated and the account reverts to the Free plan with its limits, without deleting loaded data.',
            'Payments are processed via MercadoPago, PayPal, Stripe or bank transfer. Church System does not store credit/debit card data; payment data is managed by the integrated payment gateways.',
            'The titular may downgrade to the Free plan at any time from Billing Settings ("Downgrade to Free"); the downgrade takes effect immediately on the platform.',
            'If there was an active recurring charge in MercadoPago or PayPal, the cancellation of the renewal must be requested at legal@churchsystem.com.ar. There are no proportional refunds for mid-month cancellations.',
          ],
        },
        // 8. Availability and maintenance
        {
          titulo: '8. Availability and Maintenance',
          parrafos: [
            'Church System will endeavor to maintain the service operational but does not guarantee uninterrupted availability. The service may be affected by maintenance, updates or factors outside its reasonable control (including but not limited to connectivity failures, natural disasters, DDoS attacks, legal coercions).',
            'Church System will not be liable for losses resulting from service interruptions, third-party failures or force majeure. Scheduled maintenance notifications will be published with at least 48 hours\' advance notice when possible.',
          ],
        },
        // 9. Beta and experimental features
        {
          titulo: '9. Beta and Experimental Features',
          parrafos: [
            'Beta Warning: This platform is in beta stage. Some features may change, fail or not be available at any time. Church System does not guarantee the availability, continuity or proper functioning of any beta feature.',
            'Do not use Church System as the sole critical data backup. Data must be backed up in independent local systems. The beta platform is intended solely for testing and feedback purposes.',
          ],
        },
        // 10. Limitation of liability
        {
          titulo: '10. Limitation of Liability',
          parrafos: [
            'Church System will not be liable for:',
            '● Decisions of the user organization based on information, data or reports obtained through the platform;',
            '● Data loaded without the titular\'s authorization or in violation of applicable law;',
            '● Data loss without the organization\'s own backup;',
            '● Use of compromised or shared credentials by church staff;',
            '● Interruptions of third-parties (payment providers, servers, network connectivity);',
            '● Indirect, incidental, consequential or punitive damages of any kind, under any theory of liability including contract, tort (including negligence) or other;',
            '● Costs associated with data recovery, loss of revenues or business interruption.',
            'The total aggregated liability of Church System for any claim arising out of or relating to these Terms will not exceed the total amount of fees paid by the User in the twelve (12) months immediately preceding the event giving rise to the claim.',
            'Some jurisdictions do not allow the exclusion of warranties or the limitation of liability in certain cases. In such cases, liability will be limited to the extent permitted by applicable law.',
          ],
        },
        // 11. Cancellation and deletion
        {
          titulo: '11. Cancellation and Deletion',
          parrafos: [
            'Downgrading to the Free plan from Billing Settings does not delete data: it only limits functionalities and account limits. Data will remain under the Free plan with its applicable limits.',
            'The account may be deleted from User Profile → Delete My Account (with password confirmation) or by writing to legal@churchsystem.com.ar. The account will be deactivated immediately and personal data will be deleted within thirty (30) calendar days. Technical backups will be retained fourteen (14) days and then permanently deleted; some audit log records may be retained up to three hundred sixty-five (365) days for legal and regulatory obligations.',
            'The user organization recognizes that deletion of data from the platform does not delete existing backup copies until their programmed rotation cycle.',
            'Church System will not be liable for data loss that the user has not backed up in its own systems prior to requesting account cancellation.',
          ],
        },
        // 12. Applicable Law
        {
          titulo: '12. Applicable Law',
          parrafos: [
            'These Terms shall be governed by and construed in accordance with the laws of the State of Arkansas, United States, without regard to its conflict of law principles. Any dispute, controversy or claim arising out of or relating to these Terms, their existence, validity, interpretation, performance, breach, or termination, shall be resolved by arbitration in accordance with the rules of the American Arbitration Association (AAA) before a single arbitrator in Little Rock, Arkansas, United States. The parties hereby waive any right to a jury trial.',
            'If User accesses Church System from outside the United States, also applicable laws of the User\'s country of residence apply in regard to matters not governed by Arkansas law. Notwithstanding the foregoing, arbitration provisions and dispute resolution clauses herein contained shall remain in full force and effect.',
          ],
        },
      ],
    },

    // ── Versión Unión Europea ────────────────────────────────────────────────
    eu: {
      version: '2.1',
      titulo: 'Terms of Use — Church System (European Union)',
      secciones: [
        // 1. Identification
        {
          titulo: '1. Identification of Provider',
          parrafos: [
            'Church System S.A.S. is a technology company registered in the Republic of Argentina, with operations within the European Union under the representative office. The Church System platform is administrative management software for churches, Christian communities and nonprofit organizations, compliant with Regulation (EU) 2016/679 (General Data Protection Regulation - GDPR) and Directive 2002/58/eg (ePrivacy Directive).',
            'Legal contact: legal@churchsystem.com.ar. The platform does not operate as a church, religious authority, financial entity, public accountant or legal advisor.',
          ],
        },
        // 2. Acceptance
        {
          titulo: '2. Acceptance',
          parrafos: [
            'By registering, creating an account or using Church System, the User accepts these Terms along with the Privacy Policy (compliant with GDPR Article 13-14) and the Cookies Policy. The User organization declares that it has the authority to obligate same and assume responsibility hereunder.',
            'Consent is deemed given upon completion of registration and clicking "Accept" after having been informed about the data processing operations pursuant to GDPR. The User organization warrants that it has the legal authority to grant such consent on behalf of all members of the organization.',
          ],
        },
        // 3. Nature of service
        {
          titulo: '3. Nature of Service',
          parrafos: [
            'Church System is a technology provider of administrative management software. It is not a church, religious authority, financial advisor, public accountant or legal advisor for organizational decisions. The service may include: management of people and contacts; groups, ministries and areas; attendance, reports and statistics; roles and permissions; messages and notifications; data export; beta or experimental features, all in compliance with GDPR and ePrivacy Directive.',
            'User acknowledges and agrees that Church System provides administrative support tools and that all business, pastoral, financial or operational decisions must be taken by the user organization at its own account and risk, in compliance with applicable EU laws.',
          ],
        },
        // 4. Responsibility over data
        {
          titulo: '4. Responsibility Over Data',
          parrafos: [
            'The user organization is responsible for the data it loads into Church System. It must verify that it has legal basis, consent or sufficient authorization to register, view, modify, share, export or delete personal or financial information in compliance with GDPR. Church System does not pre-control the content loaded by each organization and does not verify the truthfulness, legality or origin of the data, acting solely as a data processor pursuant to the terms agreed upon.',
            'The user organization is solely responsible for ensuring compliance with all applicable EU laws to its data, including but not limited to GDPR (Regulation (EU) 2016/679), Directive 2002/58/EC (ePrivacy), and any other sector-specific regulations in force in its jurisdiction.',
          ],
        },
        // 5. Sensitive data and minors
        {
          titulo: '5. Sensitive Data and Minors',
          parrafos: [
            'Since the platform is for religious communities, certain data may reveal beliefs or community participation. The organization must treat them with special care. For minors\' data, parental guardian legal authorization is obligatory pursuant to GDPR Article 8 and relevant national laws.',
            'Who publishes third-party data (including minors) declares having the necessary consent or acting as legal representative thereof. Church System does not verify the age or consent of the data loaded, acting solely as a data processor.',
          ],
        },
        // 6. Prohibited conduct
        {
          titulo: '6. Prohibited Conduct',
          parrafos: [
            'The following are prohibited to the User:',
            '● Illegal, fraudulent or discriminatory acts in the loading or management of data, in violation of GDPR or other applicable EU directives;',
            '● Loading data obtained without the titular\'s authorization or in violation of applicable law, including GDPR Chapters IV-V on data transfers;',
            '● Sending spam or unauthorized communications through the platform, in violation of ePrivacy Directive;',
            '● Selling or marketing databases or any information extracted from Church System without written authorization, in violation of GDPR Chapters II-V on data processing;',
            '● Reverse engineering, reverse engineering or attempts at unauthorized access to the system;',
            '● Sharing access credentials or creating false or fraudulent accounts;',
            '● Using the platform for purposes foreign to the administrative, pastoral or financial management of the church or organization, in violation of the agreed terms.',
            'Violation of these prohibitions will result in immediate rescission of the account, without refund of fees already paid, and Church System may claim damages for breach of contract, without prejudice to the rights conferred under GDPR.',
          ],
        },
        // 7. Plans, prices and payments
        {
          titulo: '7. Plans, Prices and Payments',
          parrafos: [
            'Church System offers a Free plan and paid plans with different functionalities. Monthly vigente prices, currency and payment methods are informed at registration and in the billing panel according to the country. New churches benefit from a 30-day free trial without a credit card.',
            'Upon expiration of the free trial period without a confirmed payment, or upon an unpaid subscription expiring, paid features are deactivated and the account reverts to the Free plan with its limits, without deleting loaded data, complying with GDPR right to data portability and erasure.',
            'Payments are processed via MercadoPago, PayPal, Stripe or bank transfer. Church System does not store credit/debit card data; payment data is managed by the integrated payment gateways, ensuring GDPR compliance.',
            'The titular may downgrade to the Free plan at any time from Billing Settings ("Downgrade to Free"); the downgrade takes effect immediately on the platform, respecting GDPR data erasure obligations.',
            'If there was an active recurring charge in MercadoPago or PayPal, the cancellation of the renewal must be requested at legal@churchsystem.com.ar. There are no proportional refunds for mid-month cancellations, complying with GDPR on unfair commercial practices.',
          ],
        },
        // 8. Availability and maintenance
        {
          titulo: '8. Availability and Maintenance',
          parrafos: [
            'Church System will endeavor to maintain the service operational but does not guarantee uninterrupted availability. The service may be affected by maintenance, updates or factors outside its reasonable control (including but not limited to connectivity failures, natural disasters, DDoS attacks, legal coercions compliant with GDPR art. 32).',
            'Church System will not be liable for losses resulting from service interruptions, third-party failures or force majeure. Scheduled maintenance notifications will be published with at least 48 hours\' advance notice when possible.',
            'Church System implements appropriate technical and organisational measures pursuant to GDPR Art. 32 to ensure a level of security appropriate to the risk.',
          ],
        },
        // 9. Beta and experimental features
        {
          titulo: '9. Beta and Experimental Features',
          parrafos: [
            'Beta Warning: This platform is in beta stage. Some features may change, fail or not be available at any time. Church System does not guarantee the availability, continuity or proper functioning of any beta feature, complying with GDPR Art. 8 on conditions applicable to child\'s consent.',
            'Do not use Church System as the sole critical data backup. Data must be backed up in independent local systems. The beta platform is intended solely for testing and feedback purposes, complying with GDPR on fair processing.',
          ],
        },
        // 10. Limitation of liability
        {
          titulo: '10. Limitation of Liability',
          parrafos: [
            'Church System will not be liable for:',
            '● Decisions of the user organization based on information, data or reports obtained through the platform, in compliance with GDPR art. 8;',
            '● Data loaded without the titular\'s authorization or in violation of applicable GDPR;',
            '● Data loss without the organization\'s own backup, complying with GDPR Art. 17 (right to erasure);',
            '● Use of compromised or shared credentials by church staff, complying with GDPR Art. 32;',
            '● Interruptions of third-parties (payment providers, servers, network connectivity), complying with GDPR Art. 32;',
            '● Indirect, incidental, consequential or punitive damages of any kind, under any theory of liability including contract, tort (including negligence) or other, complying with GDPR Art. 8;',
            '● Costs associated with data recovery, loss of revenues or business interruption, complying with GDPR Art. 8.',
            'The total aggregated liability of Church System for any claim arising out of or relating to these Terms will not exceed the total amount of fees paid by the User in the twelve (12) months immediately preceding the event giving rise to the claim, complying with GDPR Art. 8.',
            'Some EU member states do not allow the exclusion of warranties or the limitation of liability in certain cases. In such cases, liability will be limited to the extent permitted by the applicable law of the relevant member state, without prejudice to GDPR minimum standards.',
          ],
        },
        // 11. Cancellation and deletion
        {
          titulo: '11. Cancellation and Deletion',
          parrafos: [
            'Downgrading to the Free plan from Billing Settings does not delete data: it only limits functionalities and account limits, complying with GDPR data portability right (Art. 20) and erasure right (Art. 17). Data will remain under the Free plan with its applicable limits, complying with GDPR.',
            'The account may be deleted from User Profile → Delete My Account (with password confirmation) or by writing to legal@churchsystem.com.ar, complying with GDPR right to erasure (Art. 17). The account will be deactivated immediately and personal data will be deleted within thirty (30) calendar days complying with GDPR Art. 17, without prejudice to the right to data portability (Art. 20). Technical backups will be retained fourteen (14) days and then permanently deleted complying with GDPR storage limitation principle (Art. 5.1(e)); some audit log records may be retained up to three hundred sixty-five (365) days for legal and regulatory obligations complying with GDPR Art. 11 and national law.',
            'The user organization recognizes that deletion of data from the platform does not delete existing backup copies until their programmed rotation cycle, complying with GDPR storage limitation principle.',
            'Church System will not be liable for data loss that the user has not backed up in its own systems prior to requesting account cancellation, complying with GDPR Art. 32 on security of processing.',
          ],
        },
        // 12. Applicable Law
        {
          titulo: '12. Applicable Law',
          parrafos: [
            'These Terms shall be governed by and construed in accordance with the laws of Ireland, without regard to its conflict of law principles, and all GDPR provisions shall apply as the lex specialis. Any dispute, controversy or claim arising out of or relating to these Terms, their existence, validity, interpretation, performance, breach, or termination, shall be settled finally by arbitration seated in Dublin, Ireland, before a single arbitrator, applying Irish law and EU law, as the case may be. The parties hereby waive any right to a jury trial.',
            'If User accesses Church System from outside the European Union, also applicable laws of the User\'s country of residence apply in regard to matters not governed by Irish law and GDPR. Notwithstanding the foregoing, arbitration provisions and dispute resolution clauses herein contained shall remain in full force and effect.',
            'User organization is established within the European Union: Disputes shall be brought before the courts of the User\'s country of establishment, without prejudice to the arbitration clause above.',
          ],
        },
      ],
    },

    // ── Versión Latinoamérica ────────────────────────────────────────────────
    la: {
      version: '2.1',
      titulo: 'Términos de Uso — Church System (Latinoamérica)',
      secciones: [
        // 1. Identificación
        {
          titulo: '1. Identificación del proveedor',
          parrafos: [
            'Church System S.A.S. es una empresa tecnológica registrada en la República Argentina, con operaciones en varios países de Latinoamérica. La plataforma Church System es un software de gestión administrativa para iglesias, comunidades cristianas y organizaciones sin fines de lucro de la región.',
            'Contacto legal: legal@churchsystem.com.ar. La plataforma no opera como iglesia, autoridad religiosa, entidad financiera, contador público ni asesor legal.',
          ],
        },
        // 2. Aceptación
        {
          titulo: '2. Aceptación',
          parrafos: [
            'Al registrarse, crear una cuenta o utilizar Church System, el usuario acepta estos Términos junto con la Política de Privacidad y la Política de Cookies. Quien utiliza Church System en nombre de una organización declara tener facultades suficientes para hacerlo y asumir la responsabilidad aquí contemplada.',
            'El consentimiento se considera prestado al completar el registro y hacer clic en "Aceptar". El no aceptar estos Términos implica el uso no autorizado de la plataforma y dará lugar a la cancelación de la cuenta sin previo aviso.',
          ],
        },
        // 3. Naturaleza del servicio
        {
          titulo: '3. Naturaleza del servicio',
          parrafos: [
            'Church System es un proveedor tecnológico de software de gestión administrativa. No es una iglesia, autoridad religiosa, organismo fiscal, asesor legal, contador público ni responsable de decisiones institucionales de las organizaciones usuarias. El servicio puede incluir: gestión de personas y contactos; grupos, ministerios y áreas; asistencia, reportes y estadísticas; roles y permisos; mensajes y notificaciones; exportación de datos; funcionalidades beta o experimentales.',
            'El usuario comprende y acepta que Church System provee herramientas de apoyo administrativo y que toda decisión empresarial, pastoral, financiera o operativa debe ser tomada por la organización usuaria por su propia cuenta y riesgo.',
          ],
        },
        // 4. Responsabilidad sobre los datos
        {
          titulo: '4. Responsabilidad sobre los datos',
          parrafos: [
            'La organización usuaria es responsable por los datos que cargue. Debe verificar que cuenta con base legal, consentimiento o autorización suficiente para registrar, consultar, modificar, compartir, exportar o eliminar información personal o financiera. Church System no controla preventivamente el contenido cargado por cada organización.',
            'La iglesia u organización usuaria es la única responsable de cumplir sus obligaciones contables, impositivas, laborales y de cualquier otra índole en su jurisdicción, incluyendo la conservación de documentación respaldatoria fuera de la plataforma cuando la ley lo exija.',
          ],
        },
        // 5. Datos sensibles y menores de edad
        {
          titulo: '5. Datos sensibles y menores de edad',
          parrafos: [
            'Dado que la plataforma es para comunidades religiosas, ciertos datos pueden revelar creencias o participación comunitaria. La organización debe tratarlos con especial cuidado. Para datos de menores, es obligatorio contar con autorización suficiente de padres, tutores o representantes legales.',
            'Quien pubblica datos de terceros (incluyendo menores) declara tener el consentimiento necesario o actuar en representación legal de tales terceros. Church System no verifica la edad ni el consentimiento de los datos cargados.',
          ],
        },
        // 6. Conductas prohibidas
        {
          titulo: '6. Conductas prohibidas',
          parrafos: [
            'Queda prohibido al usuario:',
            '● Actos ilegales, fraudulentos o discriminatorios en la carga o gestión de datos;',
            '● Cargar datos obtenidos sin autorización del titular o en violación a la normativa aplicable;',
            '● Enviar spam o comunicaciones no autorizadas a través de la plataforma;',
            '● Vender o comercializar bases de datos o cualquier información extraída de Church System sin autorización;',
            '● Ingeniería inversa o intentos de acceso no autorizado al sistema;',
            '● Compartir credenciales de acceso o crear cuentas falsas o fraudulentas;',
            '● Usar la plataforma para fines ajenos a la gestión comunitaria, administrativa o financiera de la iglesia u organización.',
            'El incumplimiento de estas prohibiciones dará lugar a la rescisión inmediata de la cuenta, sin reembolso de pagos ya realizados, y Church System podrá reclamar daños y perjuicios por incumplimiento contractual.',
          ],
        },
        // 7. Planes, precios y pagos
        {
          titulo: '7. Planes, precios y pagos',
          parrafos: [
            'Church System ofrece un plan Free y planes pagos con distintas funcionalidades. Los precios mensuales vigentes, la moneda y los medios de pago se informan en el registro y en el panel de facturación según el país. Las iglesias nuevas cuentan con 30 días de prueba gratuita sin tarjeta de crédito.',
            'Al finalizar el período de prueba sin un pago confirmado, o al vencer una suscripción impaga, se desactivan las funcionalidades pagas y la cuenta pasa al plan Free con sus límites, sin eliminar los datos cargados.',
            'Los pagos se procesan mediante MercadoPago, PayPal, Stripe o transferencia; Church System no almacena datos de tarjetas de crédito/débito. Los datos de pago son gestionados por las pasarelas de pago integradas.',
            'El titular puede bajar al plan Free en cualquier momento desde Configuración → Facturación ("Bajar a Free"); la baja se aplica de inmediato en la plataforma.',
            'Si existía un cobro recurrente activo en MercadoPago o PayPal, la cancelación de la renovación debe solicitarse a legal@churchsystem.com.ar. No hay reembolsos proporcionales por cancelaciones medio mes.',
          ],
        },
        // 8. Disponibilidad y mantenimiento
        {
          titulo: '8. Disponibilidad y mantenimiento',
          parrafos: [
            'Church System procurará mantener el servicio operativo pero no garantiza disponibilidad ininterrumpida. El servicio puede verse afectado por mantenimiento, actualizaciones o factores externos fuera de su control razonable (incluyendo pero no limitándose a fallos de conectividad, desastres naturales, ataques DDoS, coerciones legales).',
            'Church System no será responsable por pérdidas derivadas de interrupciones del servicio, fallos de terceros o fuerza mayor. Las notificaciones de mantenimiento programado se publicarán con al menos 48 horas de antelación cuando sea posible.',
          ],
        },
        // 9. Beta y funciones experimentales
        {
          titulo: '9. Beta y funciones experimentales',
          parrafos: [
            'Advertencia Aviso Beta: Esta plataforma está en etapa beta. Algunas funciones pueden cambiar, fallar o no estar disponibles en cualquier momento. Church System no garantiza la disponibilidad, continuidad o funcionamiento de cualquier función beta.',
            'No use Church System como único respaldo de información crítica. Los datos deben respaldarse en sistemas locales independientes. La plataforma beta es solo para fines de prueba y retroalimentación.',
          ],
        },
        // 10. Limitación de responsabilidad
        {
          titulo: '10. Limitación de responsabilidad',
          parrafos: [
            'Church System no será responsable por:',
            '● Decisiones de la organización usuaria basadas en la información, datos o reportes obtenidos a través de la plataforma;',
            '● Datos cargados sin autorización del titular o en violación a la normativa aplicable;',
            '● Pérdida de datos sin respaldo propio por parte de la organización usuaria;',
            '● Uso de credenciales comprometidas o compartidas por personal de la iglesia;',
            '● Interrupciones de terceros (proveedores de pago, servidores, conectividad de red);',
            '● Daños indirectos, incidentales, consecuenciales o punitivos de cualquier tipo, bajo alguna teoría de responsabilidad seja contrato, agravio (incluyendo negligencia) u otro;',
            '● Costos derivados de la recuperación de datos, pérdida de ingresos o interrupción del negocio.',
            'La responsabilidad total agregada de Church System por cualquier reclamo derivado de estos Términos no excederá el monto total de las tarifas pagas por la iglesia u organización en los doce (12) meses inmediatamente anteriores al evento que dio origen al reclamo.',
            'Algunas jurisdicciones no permiten la exclusión de garantías o la limitación de responsabilidad en ciertos casos. En dichos casos, la responsabilidad se limitará en la medida máxima permitida por la ley aplicable.',
          ],
        },
        // 11. Baja y eliminación
        {
          titulo: '11. Baja y eliminación',
          parrafos: [
            'Bajar al plan Free desde Configuración → Facturación no elimina los datos: solo limita las funcionalidades y los límites de la cuenta. Los datos permanecerán en la base de datos bajo el plan Free con sus límites aplicables.',
            'La cuenta puede eliminarse desde Mi Perfil → Eliminar mi cuenta (con confirmación de contraseña) o escribiendo a legal@churchsystem.com.ar. La cuenta se desactivará de inmediato y los datos personales se eliminarán dentro de los 30 (treinta) días. Los respaldos técnicos (backups) se conservarán 14 (catorce) días y luego se borrarán; algunos registros técnicos y logs de auditoría pueden conservarse por obligaciones legales.',
            'La iglesia u organización usuaria reconoce que la eliminación de datos de la plataforma no elimina copia de seguridad existentes en servidores de respaldo hasta su ciclo de rotación programado.',
            'Church System no será responsable por la pérdida de datos que no haya respaldado el usuario en sistemas propios prior a solicitar la baja de cuenta.',
          ],
        },
        // 12. Ley aplicable
        {
          titulo: '12. Ley aplicable',
          parrafos: [
            'Estos Términos se rigen por las leyes de la República Argentina, con plena vigencia en los países de Latinoamérica que han adoptado normas similares de protección de datos y relaciones contractuales. Cualquier controversia se someterá a los tribunales competentes de la República Argentina, salvo que las leyes locales del país del usuario establezcan normas más favorables para este último, las cuales serán applicables en lo pertinente.',
            'Si el usuario accede a Church System desde un país de Latinoamérica distinto a la Argentina, también se aplican las leyes locales de dicho país en lo que no sea contrario a las disposiciones inderogables de la ley argentina y los tratados internacionales suscritos por los países de la región.',
          ],
        },
      ],
    },
  },

  // ── ORACIÓN ──────────────────────────────────────────────────────────────
  oracion: {
    // ── Versión Argentina ───────────────────────────────────────────────────
    ar: {
      version: '1.3',
      titulo: 'Términos del módulo de Oración — República Argentina',
      secciones: [
        {
          titulo: '1. Objeto y carácter opcional',
          parrafos: [
            'El módulo de Oración permite a los miembros de la iglesia publicar pedidos de oración y registrar apoyos ("orando por esto") entre personas autorizadas de la propia iglesia. Es completamente opcional y puede dejar de usarse en cualquier momento.',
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
            '"Orando por esto" es un registro de intención y acompañamiento de la comunidad. La plataforma no garantiza ninguna respuesta, intervención ni resultado, ni sustituye el acompañamiento pastoral personal, la atención profesional de la salud, ni el asesoramiento psicológico, médico, legal o financiero.',
            'Ante situaciones de riesgo para personas (salud urgente, violencia, autolesión), el pedido de oración no reemplaza contactar de inmediato a los servicios de emergencia y profesionales correspondientes.',
          ],
        },
        {
          titulo: '5. Conservación y baja de datos',
          parrafos: [
            'Los pedidos se conservan mientras la cuenta esté activa o hasta que su autor o el Pastor General los borre. El borrado es lógico en la base (soft-delete) y los datos salen de los backups conforme a los plazos técnicos de rotación.',
            'Cualquier persona puede pedir a la iglesia la baja de un pedido que la mencione; la iglesia debe atender la solicitud sin demoras injustificadas.',
          ],
        },
        {
          titulo: '6. Actualizaciones de estos términos',
          parrafos: [
            'Si los términos cambian de versión, el módulo vuelve a bloquearse hasta que un Pastor General acepte la nueva versión. La aceptación queda registrada con iglesia, usuario, versión, fecha y dirección IP.',
          ],
        },
      ],
    },

    // ── Versión Estados Unidos ──────────────────────────────────────────────
    us: {
      version: '1.3',
      titulo: 'Prayer Module Terms — United States',
      secciones: [
        {
          titulo: '1. Object and Optional Nature',
          parrafos: [
            'The prayer module allows members of the church to publish prayer requests and record supports ("praying for this") among authorized persons from the own church. It is completely optional and may be discontinued at any time.',
            'By activating the module, the Pastor General accepts these terms on behalf of the church and assumes pastoral responsibility for its moderation and use.',
          ],
        },
        {
          titulo: '2. Sensitive Personal Data and Consent',
          parrafos: [
            'A prayer request may contain sensitive personal data (health, family, economic or spiritual situation) of the person publishing it and, occasionally, of third parties named in the text.',
            'Only own prayer requests or those of third parties with their express consent should be published. Sensitive data of other persons —especially minors— must not be included without that consent. In doubt, the request should be loaded in private mode.',
          ],
        },
        {
          titulo: '3. Private Mode',
          parrafos: [
            'Prayers marked as private are only visible to their author and to the Pastor General, both in the interface and in the API.',
            'Private mode reduces exposure within the platform, but does not convert the prayer into a confidential communication: it continues to be stored on the platform\'s servers and may be visible to technical administrators in the framework of support and security.',
          ],
        },
        {
          titulo: '4. Access and Moderation',
          parrafos: [
            'The module is visible for the church\'s enabled roles. The author may change the state of his request (active, pending, answered, archived) and delete it; the Pastor General may moderate any request from his church.',
            'The church is responsible for moderating contents, removing inappropriate prayers and responding to claims from the persons mentioned. Church System may remove contents upon well-founded complaints and in compliance with applicable law.',
          ],
        },
        {
          titulo: '5. Nature of the Service',
          parrafos: [
            '"Praying for this" is a record of intention and community accompaniment. The platform does not guarantee any response, intervention nor result, nor does it substitute personal pastoral accompaniment, professional health attention, nor psychological, medical, legal or financial advice.',
            'In situations of risk to persons (urgent health, violence, self-mutilation), the prayer request does not replace contacting emergency services and corresponding professionals immediately.',
          ],
        },
        {
          titulo: '5. Conservation and Deletion of Data',
          parrafos: [
            'Prayers are conserved while the account is active or until their author or the Pastor General deletes them. Deletion is logical in the base (soft-delete) and data exit from backups according to technical rotation periods.',
            'Any person may request the church the deletion of a prayer that mentions him/her; the church must attend the request without unjustifiable delays.',
          ],
        },
        {
          titulo: '6. Updates of these Terms',
          parrafos: [
            'If the terms change version, the module will be blocked again until a Pastor General accepts the new version. Acceptance is recorded with church, user, version, date and IP address.',
          ],
        },
      ],
    },

    // ── Versión Unión Europea ───────────────────────────────────────────────
    eu: {
      version: '1.3',
      titulo: 'Prayer Module Terms — European Union',
      secciones: [
        {
          titulo: '1. Object and Optional Nature',
          parrafos: [
            'The prayer module allows members of the church to publish prayer requests and record supports ("praying for this") among authorized persons from the own church. It is completely optional and may be discontinued at any time.',
            'By activating the module, the Pastor General accepts these terms on behalf of the church and assumes pastoral responsibility for its moderation and use, in compliance with GDPR.',
          ],
        },
        {
          titulo: '2. Sensitive Personal Data and Consent',
          parrafos: [
            'A prayer request may contain sensitive personal data (health, family, economic or spiritual situation) of the person publishing it and, occasionally, of third parties named in the text.',
            'Only own prayer requests or those of third parties with their express consent should be published. Sensitive data of other persons —especially minors— must not be included without that consent. In doubt, the request should be loaded in private mode, complying with GDPR Art. 8 on conditions applicable to child\'s consent.',
          ],
        },
        {
          titulo: '3. Private Mode',
          parrafos: [
            'Prayers marked as private are only visible to their author and to the Pastor General, both in the interface and in the API.',
            'Private mode reduces exposure within the platform, but does not convert the prayer into a confidential communication: it continues to be stored on the platform\'s servers and may be visible to technical administrators in the framework of support and security, complying with GDPR Art. 32.',
          ],
        },
        {
          titulo: '4. Access and Moderation',
          parrafos: [
            'The module is visible for the church\'s enabled roles. The author may change the state of his request (active, pending, answered, archived) and delete it; the Pastor General may moderate any request from his church, complying with GDPR Art. 32 on security of processing.',
            'The church is responsible for moderating contents, removing inappropriate prayers and responding to claims from the persons mentioned. Church System may remove contents upon well-founded complaints and in compliance with GDPR, Art. 21 on rectification and Art. 17 on erasure.',
          ],
        },
        {
          titulo: '5. Nature of the Service',
          parrafos: [
            '"Praying for this" is a record of intention and community accompaniment. The platform does not guarantee any response, intervention nor result, nor does it substitute personal pastoral accompaniment, professional health attention, nor psychological, medical, legal or financial advice, complying with GDPR Art. 8 on conditions applicable to child\'s consent.',
            'In situations of risk to persons (urgent health, violence, self-mutilation), the prayer request does not replace contacting emergency services and corresponding professionals immediately, complying with GDPR on duty of care.',
          ],
        },
        {
          titulo: '5. Conservation and Deletion of Data',
          parrafos: [
            'Prayers are conserved while the account is active or until their author or the Pastor General deletes them. Deletion is logical in the base (soft-delete) and data exit from backups according to technical rotation periods complying with GDPR storage limitation principle (Art. 5.1.e).',
            'Any person may request the church the deletion of a prayer that mentions him/her complying with GDPR right to erasure (Art. 17). Any person may exercise the right to data portability complying with GDPR Art. 20.',
            'Any person may request the church the deletion of a prayer that mentions him/her; the church must attend the request without unjustifiable delays.',
          ],
        },
        {
          titulo: '6. Updates of these Terms',
          parrafos: [
            'If the terms change version, the module will be blocked again until a Pastor General accepts the new version complying with GDPR Art. 8 on conditions applicable to child\'s consent. Acceptance is recorded with church, user, version, date and IP address.',
          ],
        },
      ],
    },

    // ── Versión Latinoamérica ───────────────────────────────────────────────
    la: {
      version: '1.2',
      titulo: 'Términos del módulo de Oración — Latinoamérica',
      secciones: [
        {
          titulo: '1. Objeto y carácter opcional',
          parrafos: [
            'El módulo de Oración permite a los miembros de la iglesia publicar pedidos de oración y registrar apoyos ("orando por esto") entre personas autorizadas de la propia iglesia. Es completamente opcional y puede dejar de usarse en cualquier momento.',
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
            '"Orando por esto" es un registro de intención y acompañamiento de la comunidad. La plataforma no garantiza ninguna respuesta, intervención ni resultado, ni sustituye el acompañamiento pastoral personal, la atención profesional de la salud, ni el asesoramiento psicológico, médico, legal o financiero.',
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
  },
}

const EU_COUNTRY_CODES = new Set([
  'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT',
  'LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE',
])
const LATAM_COUNTRY_CODES = new Set([
  'BR','CL','CO','MX','PE','UY','PY','BO','EC','VE','GY','SR','PA','CR','NI',
  'HN','SV','GT','BZ','CU','DO','HT','JM','TT','BS','BB','AG','DM','GD','LC',
  'VC','KN','PR',
])

export function resolveTerminosJurisdiccion(pais = 'AR') {
  const code = String(pais || 'AR').trim().toUpperCase()
  if (code === 'US') return 'us'
  if (code === 'AR') return 'ar'
  if (EU_COUNTRY_CODES.has(code)) return 'eu'
  if (LATAM_COUNTRY_CODES.has(code)) return 'la'
  return 'ar'
}

export function getTerminosDef(modulo, pais = 'AR') {
  const moduloDef = TERMINOS[modulo]
  if (!moduloDef) return null
  const jurisdiccion = resolveTerminosJurisdiccion(pais)
  return moduloDef[jurisdiccion] || moduloDef.ar || null
}