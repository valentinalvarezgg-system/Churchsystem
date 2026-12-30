import { useNavigate } from 'react-router-dom'
import { EMAILS, SITIO, VERSION_LEGAL, FECHA_LEGAL } from '../utils/legal.js'

const c = { bg:'#0A0E1A', surf:'rgba(30,41,59,0.85)', border:'rgba(255,255,255,0.08)',
  text:'#F1F5F9', text2:'#CBD5E1', muted:'#64748B', pri:'#6B5CFF' }

function Section({ title, children }) {
  return (
    <div style={{marginBottom:32}}>
      <h2 style={{fontFamily:"'Geist',sans-serif", fontSize:17, fontWeight:700,
        color:c.text, margin:'0 0 12px', paddingBottom:8,
        borderBottom:`1px solid ${c.border}`}}>{title}</h2>
      <div style={{fontSize:14, color:c.text2, lineHeight:1.8}}>{children}</div>
    </div>
  )
}

function Li({ children }) {
  return <li style={{marginBottom:6}}>{children}</li>
}

export default function PoliticaPrivacidad() {
  const navigate = useNavigate()
  return (
    <div style={{minHeight:'100vh', background:c.bg, padding:'0 0 60px',
      fontFamily:"'Geist',sans-serif"}}>
      {/* Header */}
      <div style={{background:'rgba(30,41,59,0.9)', borderBottom:`1px solid ${c.border}`,
        padding:'16px 24px', display:'flex', alignItems:'center', gap:16,
        position:'sticky', top:0, zIndex:10, backdropFilter:'blur(12px)'}}>
        <button onClick={()=>navigate(-1)}
          style={{background:'none', border:'none', cursor:'pointer', color:c.muted,
            display:'flex', alignItems:'center', gap:6, fontSize:14, padding:0}}>
          ← Volver
        </button>
        <div style={{flex:1, textAlign:'center'}}>
          <span style={{fontFamily:"'Geist',sans-serif", fontWeight:700,
            color:c.text, fontSize:16}}>Política de Privacidad</span>
        </div>
        <div style={{fontSize:12, color:c.muted}}>v{VERSION_LEGAL}</div>
      </div>

      <div style={{maxWidth:780, margin:'0 auto', padding:'40px 24px'}}>
        {/* Intro */}
        <div style={{background:'rgba(107,92,255,0.08)', border:'1px solid rgba(107,92,255,0.2)',
          borderRadius:14, padding:'20px 24px', marginBottom:40}}>
          <div style={{fontSize:12, fontWeight:700, textTransform:'uppercase',
            letterSpacing:1.5, color:c.pri, marginBottom:6}}>Documento legal</div>
          <h1 style={{fontFamily:"'Geist',sans-serif", fontSize:24, fontWeight:800,
            color:c.text, margin:'0 0 6px'}}>Política de Privacidad de Church System</h1>
          <p style={{fontSize:13, color:c.muted, margin:0}}>
            Versión {VERSION_LEGAL} · Vigente desde {FECHA_LEGAL} · {SITIO}
          </p>
        </div>

        <Section title="1. Identificación del responsable">
          <p>Church System S.A.S. es el responsable del tratamiento de los datos personales
          proporcionados por los usuarios a través de la plataforma Church System. Nuestra
          dirección es [Domicilio social], y podemos contactarse por medio de: <a href={`mailto:${EMAILS.legal}`}
          style={{color:c.pri}}>{EMAILS.legal}</a>. Church System S.A.S. opera bajo la
          jurisdicción de la República Argentina y, para efectos de protección de datos,
          Designado un Delegado de Protección de Datos (DPD) en los términos de la normativa
          aplicable.</p>
        </Section>

        <Section title="2. Datos que tratamos">
          <p>Church System trata los siguientes datos personales proporcionados voluntariamente
          por el usuario al registrarse o utilizar la plataforma:</p>
          <ul style={{paddingLeft:20, margin:0}}>
            <Li><strong>Identificación:</strong> nombre, apellido, documento de identidad (tipo y número), email.</Li>
            <Li><strong>Información religiosa:</strong> nombre de la iglesia, cargo pastoral, rol, actividad religiosa.</Li>
            <Li><strong>Datos de contacto:</strong> teléfono, dirección (opcional).</Li>
            <Li><strong>Datos de la cuenta:</strong> plan contratado, fechas de suscripción, histórico de pagos.</Li>
            <Li><strong>Datos de uso:</strong> fecha y hora de acceso, páginas visitadas, tiempo de permanencia, dirección IP, tipo de navegador y sistema operativo.</Li>
          </ul>
        </Section>

        <Section title="3. Finalidades del tratamiento">
          <p>Church System trata los datos personales para las siguientes finalidades, siempre
          en cumplimiento de la normativa de protección de datos aplicable (GDPR, ley argentina,
          ley de cada país):</p>
          <ul style={{paddingLeft:20, margin:0}}>
            <Li><strong>Gestión administrativa:</strong> creación y mantenimiento de cuentas, iglesias, usuarios y roles.</Li>
            <Li><strong>Gestión del módulo de Finanzas:</strong> registro y control de movimientos, reportes y estadísticas financieras.</Li>
            <Li><strong>Módulo de Oración:</strong> registro y apoyo de pedidos de oración y apoyos entre miembros de la iglesia.</Li>
            <Li><strong>Comunicación:</strong> envío de notificaciones, alertas, correos electrónicos y comunicados de la plataforma.</Li>
            <Li><strong>Facturación y suscripciones:</strong> procesamiento de pagos, renovación de planes, emisión de comprobantes.</Li>
            <Li><strong>Mejora del servicio:</strong> análisis de uso, estadísticas, pruebas A/B y desarrollo de nuevas funcionalidades.</Li>
            <Li><strong>Cumplimiento legal:</strong> respuesta a solicitudes de autoridades, cumplimiento de obligaciones legales y regulatorias.</Li>
          </ul>
        </Section>

        <Section title="4. Base legal para el tratamiento">
          <p>El tratamiento de datos personales por parte de Church System se fundamenta en las siguientes bases legales, según la normativa aplicable:</p>
          <ul style={{paddingLeft:20, margin:0}}>
            <Li><strong>Consentimiento del interesado:</strong> el usuario ha prestado su consentimiento libre, específico e informado para una o más finalidades específicas. El consentimiento se puede retirar en cualquier momento.</Li>
            <Li><strong>Ejecución de un contrato:</strong> el tratamiento es necesario para la ejecución del contrato de servicio suscripto entre Church System S.A.S. y la organización usuaria.</Li>
            <Li><strong>Cumplimiento de obligación legal:</strong> el tratamiento es necesario para cumplir con una obligación a la que Church System S.A.S. está sometida en virtud de la normativa aplicable.</Li>
            <Li><strong>Interés legítimo:</strong> el tratamiento es necesario para los intereses legítimos perseguidos por Church System S.A.S., siempre que no prevalezcan los intereses o derechos fundamentales del interesado.</Li>
          </ul>
          <p style={{fontSize:12, color:c.muted, marginTop:10}}>
            Bienvenido/a a Church System! Al registrarse y aceptar estos términos, usted consiente el tratamiento de sus datos personales según lo descrito en esta Política de Privacidad.<br/>
            Ao se registrar e aceitar estes termos, você consente o tratamento de seus dados pessoais conforme descrito nesta Política de Privacidade.<br/>
            Welcome to Church System! By registering and accepting these terms, you consent to the processing of your personal data as described in this Privacy Policy.<br/>
            ¡Bienvenido/a a Church System! Al registrarse y aceptar estos términos, usted consiente el tratamiento de sus datos personales conforme lo descrito en esta Política de Privacidad.
          </p>
        </Section>

        <Section title="5. Destinatarios de las comunicaciones">
          <p>Church System no vende ni comercializa los datos personales de los usuarios a terceros. Sin embargo, pueden ser comunicados a:</p>
          <ul style={{paddingLeft:20, margin:0}}>
            <Li>Proveedores de servicios tecnicos (servidores, bases de datos, mantenimiento de la plataforma) obligados por contrato a confidencialidad y seguridad de datos.</Li>
            <Li>Pasarelas de pago (MercadoPago, PayPal, Stripe) exclusivamente para el procesamiento de transacciones financieras, conforme a sus políticas de privacidad respetuosas con la normativa de protección de datos.</Li>
            <Li>Autoridades judiciales o regulatorias, cuando Church System S.A.S. esté obligada legalmente a divulgar datos en respuesta a solicitudes válidas de dichas autoridades.</Li>
          </ul>
        </Section>

        <Section title="6. Transferencia internacional de datos">
          <p>Los datos personales pueden ser transferidos y almacenados en servidores ubicados fuera del país o la región del usuario, incluidos servidores ubicados en la República Argentina y otros jurisdíciones donde Church System S.A.S. o sus proveedores de servicios mantienen instalaciones. Church System S.A.S. garantiza que todas las transferencias internacionales de datos se realizan en cumplimiento de la normativa de protección de datos aplicable, sin perjuicio de los Mecanismos de Adecuación (Standard Contractual Clauses, GDPR), mecanismos de rendición de cuentas y normativas locales de cada país. Church System S.A.S. firman contratos por contrato con sus proveedores de servicios para garantizar un nivel de protección de datos adecuado en todo momento.</p>
        </Section>

        <Section title="6. Conservación de datos">
          <p>Church System conservará los datos personales durante el tiempo necesario para cumplir con las finalidades para las que fueron raccolti, o durante el tiempo que la cuenta de la iglesia/u organización usuaria esté activa, o durante el tiempo que el usuario no solicite el borrado de sus datos. En términos generales:</p>
          <ul style={{paddingLeft:20, margin:0}}>
            <Li><strong>Datos de la cuenta:</strong> mientras la iglesia/u organización usuaria mantenga la cuenta activa.</Li>
            <Li><strong>Histórico de pagos:</strong> durante el período de la suscripción + 3 (tres) años para fines fiscales y contables.</Li>
            <Li><strong>Datos de uso:</strong> durante 1 (un) año desde la última actividad del usuario.</Li>
            <Li><strong>Datos de oración y financiero eliminados:</strong> los datos personales solicitados para su borrado serán eliminados dentro de los 30 (treinta) días calendario, conforme a lo establecido en la Sección 11 de los Términos y Condiciones.</Li>
            <Li><strong>Backups técnicos:</strong> se conservarán 14 (catorce) días y luego se borrarán definitivamente, conforme a la política de rotación de backups de Church System S.A.S.</Li>
          </ul>
        </Section>

        <Section title="7. Derechos del titular de los datos">
          <p>En virtud de la normativa de protección de datos aplicable, el usuario tiene los siguientes derechos:</p>
          <ul style={{paddingLeft:20, margin:0}}>
            <Li><strong>Derecho de acceso:</strong> obtener confirmación sobre si Church System S.A.S. está tratando sus datos personales, y en caso afirmativo, acceder a dichos datos y a la información relacionada.</Li>
            <Li><strong>Derecho de rectificación:</strong> solicitar la rectificación de datos personales inexactos o incompletos.</Li>
            <Li><strong>Derecho de supresión («al ser olvidado»):</strong> solicitar la supresión de datos personales, salvo que existan obligaciones legales que legitimen su conservación.</Li>
            <Li><strong>Derecho de limitación del tratamiento:</strong> solicitar la limitación del tratamiento de sus datos en casos específicos.</Li>
            <Li><strong>Derecho a la portabilidad de los datos:</strong> recibir sus datos en un formato estructurado y de uso común, y transmitirlos a otro responsable, cuando tecnicamente sea posible.</Li>
            <Li><strong>Derecho de oposición:</strong> oponerse al tratamiento de sus datos personales en cualquier momento, basándose en su situación particular.</Li>
          </ul>
          <p style={{fontSize:12, color:c.muted, marginTop:10}}>
            Para ejercer cualquiera de estos derechos, el usuario puede escribir a legal@churchsystem.com.ar.<br/>
            Para exercer quaisquer desses direitos, o usuário pode escrever para legal@churchsystem.com.ar.<br/>
            To exercise any of these rights, the user can write to legal@churchsystem.com.ar.
          </p>
        </Section>

        <Section title="8. Cookies">
          <p>Church System utiliza cookies y tecnologías similares para mejorar la experiencia del usuario, diagnosticar problemas y servir contenido publicitario. Puedes informarte sobre qué cookies utilizamos y cómo gestionarlas en nuestra sección de configuración de cookies. Al utilizar Church System, el usuario consiente el uso de cookies de acuerdo con la política descrita.</p>
          <p style={{fontSize:12, color:c.muted, marginTop:10}}>
            Más información en: /politica-cookies.<br/>
            Mais informações em: /politica-de-cookies.<br/>
            More information at: /cookies-policy.
          </p>
        </Section>

        <Section title="9. Menores de edad">
          <p>Church System no trata sabaconientemente datos personales de menores de 13 (trece) años. Si es padre, madre o tutor y cree que su hijo/a nos ha proporcionado datos personales, contáctenos inmediatamente en legal@churchsystem.com.ar. Eliminaremos dichos datos tan pronto como sea posible.</p>
        </Section>

        <Section title="10. Seguridad de los datos">
          <p>Church System S.A.S. adopta las medidas técnicas y organizativas adecuadas para garantizar un nivel de seguridad adecuado al riesgo, de conformidad con la normativa de protección de datos aplicable (GDPR Art. 32, ley argentina de protección de datos). A pesar de estos esfuerzos, no se puede garantizar una seguridad absolute. La responsabilidad por la seguridad de los datos también recae en el usuario y en la organización, mediante el uso de contraseñas seguras, control de accesos y buenas prácticas de ciberseguridad.</p>
        </Section>

        {/* Contacto */}
        <div style={{background:c.surf, border:`1px solid ${c.border}`, borderRadius:14,
          padding:'24px', marginTop:40}}>
          <h3 style={{fontFamily:"'Geist',sans-serif", fontSize:16, fontWeight:700,
            color:c.text, margin:'0 0 16px'}}>Contacto delegado de protección de datos</h3>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:12}}>
            {[['Legal / DPD', EMAILS.legal],['Soporte', EMAILS.soporte],['Administración', EMAILS.admin]].map(([l,e])=>(
              <div style={{padding:'12px 14px', background:'rgba(255,255,255,0.03)',
                borderRadius:10, border:`1px solid ${c.border}`}}>
                <div style={{fontSize:11, fontWeight:700, color:c.muted, textTransform:'uppercase',
                  letterSpacing:1, marginBottom:4}}>{l}</div>
                <a href={`mailto:${e}`} style={{fontSize:13, color:c.pri,
                  textDecoration:'none'}}>{e}</a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}