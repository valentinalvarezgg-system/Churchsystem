CHURCH SYSTEM — EDICIÓN LOCAL
=============================

Esta carpeta contiene todo lo necesario para usar Church System en esta computadora.
No necesita instalar Node.js, Docker ni PostgreSQL.

PRIMERA VEZ
1. Abra la aplicación (o haga doble clic en start.command / start.bat).
2. El navegador abre la configuración inicial.
3. Cree la cuenta de administrador con su email y una contraseña propia.
4. Elija cómo se usa: solo este equipo, o este equipo + teléfonos/tablets por WiFi.

No hay usuario ni contraseña por defecto. La cuenta de administrador se crea
en la primera puesta en marcha y esa contraseña también cifra las copias de
seguridad. No la comparta y guárdela en un lugar seguro.

MACOS
1. Haga doble clic en start.command.
2. Si macOS pregunta si el archivo puede ejecutarse, abra:
   Ajustes del Sistema > Privacidad y Seguridad.
3. Permita ejecutar start.command y vuelva a hacer doble clic.

WINDOWS
1. Haga doble clic en start.bat.
2. Si Windows SmartScreen aparece, elija "Más información" y "Ejecutar de todos modos".
3. Mantenga abierta la ventana mientras usa el sistema.

OTROS DISPOSITIVOS EN LA MISMA WI-FI
La configuración inicial muestra la dirección de red, por ejemplo:
  http://192.168.1.50:4000/app/

Abra esa dirección en el navegador del teléfono o tablet. No hace falta
instalar nada. La computadora principal debe quedar encendida y conectada
a la misma WiFi mientras los demás la usan.

IMPORTANTE
- El acceso local usa HTTP sin certificado. Algunas funciones que requieren
  HTTPS (cámara, notificaciones push, PWA instalable) pueden no estar
  disponibles desde otros dispositivos. Para uso real se recomienda HTTPS
  mediante un túnel privado o un proxy local.
- El equipo principal es el servidor: si se apaga, los dispositivos no
  pueden entrar, pero los datos no se pierden.
- Nadie puede entrar desde internet: solo desde la red local.

DATOS
Los datos se guardan dentro de esta carpeta, en:
  data/pg/                  Base PostgreSQL
  data/                     Claves, logs y archivos subidos
  data/logs/                Logs de diagnóstico

Las copias de seguridad automáticas todavía no están activas en esta versión.
Mientras tanto, no borres la carpeta data/ y hacé una copia manual del sistema
cuando la aplicación esté detenida. Próximamente se agregará el backup cifrado
con la contraseña del administrador y la prueba de restauración.

DETENER
Presione Ctrl+C en la ventana o cierre la ventana de la terminal correctamente.
