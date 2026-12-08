'use strict';
window.SFRepository=class {
 constructor(){this.config=window.SMARTFINANCE_CONFIG;this.session=null;this.revision=0;this.client=null;}
 get connected(){return !!(this.config.url&&this.config.publicKey);}
 async initialize(){
  if(!this.connected)return;
  if(!window.supabase?.createClient)throw Error('No se pudo cargar el servicio de acceso. Recarga la página.');
  this.client=window.supabase.createClient(this.config.url,this.config.publicKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:sessionStorage,storageKey:'smartfinance-auth-v1'}});
  const {data,error}=await this.client.auth.getSession();if(error)throw Error(this.authError(error));
  if(data.session){const user=await this.client.auth.getUser();if(user.error)throw Error(this.authError(user.error));this.session={...data.session,user:user.data.user};}
 }
 authError(error){const code=error.code||'';if(code==='invalid_credentials')return 'El correo o la contraseña de SMARTFINANCE no son correctos. Para entrar con Google utiliza «Ingresar con Google».';if(code==='email_not_confirmed')return 'Confirma tu correo antes de ingresar. Revisa también el correo no deseado.';if(code==='user_already_exists')return 'Ya existe una cuenta con este correo. Inicia sesión o utiliza Google.';if(code==='signup_disabled')return 'El registro está deshabilitado en el servicio de cuentas.';if(['over_email_send_rate_limit','over_request_rate_limit'].includes(code))return 'Se alcanzó el límite de intentos o correos. Espera unos minutos antes de volver a intentarlo.';if(code==='email_address_not_authorized')return 'El servicio de correo todavía no está habilitado para este destinatario. La administradora debe configurar el envío de correos.';if(code==='weak_password')return 'La contraseña de SMARTFINANCE no cumple los requisitos de seguridad. Usa al menos ocho caracteres y combina letras y números.';if(code==='provider_disabled')return 'Este método de acceso aún no está habilitado por la administradora.';if(/fetch|network/i.test(error.message||''))return 'No se pudo conectar con el servicio de acceso. Revisa tu conexión e inténtalo de nuevo.';return error.message||'No fue posible acceder a tu cuenta.';}
 requireClient(){if(!this.connected||!this.client)throw Error('El servicio de cuentas aún no está conectado. La configuración de Google y la base de datos debe completarse antes de guardar información con tu cuenta.');}
 async login(email,password,signup=false){this.requireClient();const result=signup?await this.client.auth.signUp({email,password,options:{emailRedirectTo:new URL('panel-principal.html',location.href).href}}):await this.client.auth.signInWithPassword({email,password});if(result.error)throw Error(this.authError(result.error));if(!result.data.session)return {confirmationRequired:true};const user=await this.client.auth.getUser();if(user.error)throw Error(this.authError(user.error));this.session={...result.data.session,user:user.data.user};return {confirmationRequired:false};}
 async google(){
  this.requireClient();
  if(!/^https?:$/.test(new URL(location.href).protocol))throw Error('Para ingresar con Google abre SMARTFINANCE desde su enlace web o desde el servidor local; no desde el archivo HTML.');
  let response;try{response=await fetch(this.config.url+'/auth/v1/settings',{headers:{apikey:this.config.publicKey},signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(15000):undefined});}catch{throw Error('No se pudo conectar con el servicio de acceso. Revisa tu conexión e inténtalo de nuevo.');}
  if(!response.ok)throw Error('El servicio de acceso no está disponible. Inténtalo de nuevo en unos minutos.');
  const settings=await response.json();if(!settings.external?.google)throw Error('El acceso con Google aún está pendiente de activación por la administradora de SMARTFINANCE. Tus datos locales se conservan.');
  const {error}=await this.client.auth.signInWithOAuth({provider:'google',options:{redirectTo:new URL('panel-principal.html',location.href).href,queryParams:{prompt:'select_account'}}});if(error)throw Error(this.authError(error));
 }
 async request(path,options={}){
  this.requireClient();const {data,error}=await this.client.auth.getSession();if(error||!data.session)throw Error('La sesión expiró. Inicia sesión antes de guardar.');this.session=data.session;
  let response,body;try{response=await fetch(this.config.url+path,{...options,signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(15000):undefined,headers:{apikey:this.config.publicKey,Authorization:'Bearer '+this.session.access_token,'Content-Type':'application/json',...options.headers}});body=await response.text();}catch(error){throw Error(error.name==='TimeoutError'?'El servidor tardó demasiado. No se confirmó el guardado. Revisa la conexión y vuelve a intentarlo.':'No se pudo conectar con el servidor. No se confirmó el guardado. Revisa tu conexión y vuelve a intentarlo.');}
  let result;try{result=body?JSON.parse(body):null;}catch{throw Error('El servidor devolvió una respuesta no válida. No se confirmó el guardado.');}
  if(!response.ok)throw Error(response.status===401?'La sesión expiró. Vuelve a iniciar sesión.':response.status===403?'No tienes permiso para acceder a estos datos.':response.status===409?'Tu cuenta se actualizó en otro dispositivo. Recarga antes de continuar.':result?.message||'No fue posible completar la operación.');return result;
 }
 async load(){
  if(!this.session){const saved=localStorage.getItem('sf.local.v1');return saved?JSON.parse(saved):Finance.blank();}
  const rows=await this.request('/rest/v1/finance_documents?select=data,revision&user_id=eq.'+encodeURIComponent(this.session.user.id));this.revision=rows[0]?.revision||0;if(rows[0])return rows[0].data;
  const fresh=Finance.blank();fresh.profile.name=this.session.user.user_metadata?.full_name||this.session.user.user_metadata?.name||'';await this.save(fresh);return fresh;
 }
 async save(data){
  if(!this.session){try{localStorage.setItem('sf.local.v1',JSON.stringify(data));}catch{throw Error('No se pudo guardar: el almacenamiento está lleno o bloqueado.');}return;}
  const user_id=this.session.user.id;let rows;
  if(this.revision===0)rows=await this.request('/rest/v1/finance_documents',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({user_id,data,revision:1})});
  else rows=await this.request('/rest/v1/finance_documents?user_id=eq.'+encodeURIComponent(user_id)+'&revision=eq.'+this.revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({data,revision:this.revision+1})});
  if(!rows?.length)throw Error('Los datos cambiaron en otro dispositivo. Recarga antes de guardar.');this.revision=rows[0].revision;
 }
 async logout(){if(this.client){const {error}=await this.client.auth.signOut({scope:'local'});if(error)throw Error(this.authError(error));}this.session=null;sessionStorage.removeItem('sf.auth');location.href='iniciar-sesion.html';}
 async enterLocal(){if(this.client){const {error}=await this.client.auth.signOut({scope:'local'});if(error)throw Error(this.authError(error));}this.session=null;this.revision=0;sessionStorage.removeItem('sf.auth');location.href='panel-principal.html';}
};
