import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, SafeAreaView, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions
} from 'react-native';
import { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './src/lib/supabase';

type Profile = { id: string; full_name: string | null; role: 'admin' | 'user' };
type Plan = { id: string; title: string; notes: string | null; week_start: string | null };
type Feedback = { id: string; user_id: string; subject: string; answer: string; created_at: string };

const C = { bg:'#101D2D', panel:'#1B2C40', panel2:'#263B52', lime:'#B7F34A', white:'#FFFFFF', muted:'#A9B6C5', line:'#34485F' };
type Screen = 'inicio'|'entrenamiento'|'alimentacion'|'seguimiento'|'formularios'|'progreso'|'perfil'|'usuarios'|'respuestas';

function Action({ title, onPress, secondary=false, disabled=false }: { title:string; onPress:()=>void; secondary?:boolean; disabled?:boolean }) {
  return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.action, secondary && s.actionSecondary, disabled&&s.actionDisabled]}>
    <Text style={[s.actionText, secondary && {color:C.lime}]}>{title}</Text>
  </TouchableOpacity>;
}
function Field({ label, value, onChangeText, placeholder, multiline=false, secureTextEntry=false, keyboardType='default', autoCapitalize='sentences', autoCorrect=true }: any) {
  return <View style={{marginTop:12}}>
    {!!label && <Text style={s.label}>{label}</Text>}
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted}
      multiline={multiline} secureTextEntry={secureTextEntry} keyboardType={keyboardType} autoCapitalize={autoCapitalize} autoCorrect={autoCorrect}
      style={[s.field, multiline && {minHeight:100,textAlignVertical:'top'}]} />
  </View>;
}
function Tile({ icon, title, subtitle, onPress }: {icon:string;title:string;subtitle:string;onPress:()=>void}) {
  return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={s.tile}>
    <Text style={s.tileIcon}>{icon}</Text><Text style={s.tileTitle}>{title}</Text><Text style={s.tileSub}>{subtitle}</Text><Text style={s.tileGo}>ABRIR →</Text>
  </TouchableOpacity>;
}

export default function App() {
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const [session,setSession] = useState<Session|null>(null);
  const [profile,setProfile] = useState<Profile|null>(null);
  const [loading,setLoading] = useState(true);
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [screen,setScreen] = useState<Screen>('inicio');
  const [plans,setPlans] = useState<Plan[]>([]);
  const [users,setUsers] = useState<Profile[]>([]);
  const [responses,setResponses] = useState<Feedback[]>([]);
  const [selectedUser,setSelectedUser] = useState<string|null>(null);
  const [formSubject,setFormSubject] = useState('');
  const [formAnswer,setFormAnswer] = useState('');
  const [logNotes,setLogNotes] = useState('');
  const [effort,setEffort] = useState('5');
  const [planTitle,setPlanTitle] = useState('');

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false);});
    const {data:listener}=supabase.auth.onAuthStateChange((_e,next)=>setSession(next));
    return ()=>listener.subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(session?.user) loadProfile(session.user.id);
    else {setProfile(null);setPlans([]);setUsers([]);setResponses([]);setScreen('inicio');}
  },[session?.user.id]);
  useEffect(()=>{
    if(!profile) return;
    setScreen('inicio');
    if(profile.role==='admin'){loadUsers();loadResponses();}
    else loadPlans(profile.id);
  },[profile?.id,profile?.role]);

  async function loadProfile(id:string){
    const {data,error}=await supabase.from('profiles').select('id,full_name,role').eq('id',id).single();
    if(error) Alert.alert('No se pudo cargar el perfil',error.message);
    else setProfile(data as Profile);
  }
  async function loadUsers(){
    const {data,error}=await supabase.from('profiles').select('id,full_name,role').order('created_at',{ascending:false});
    if(error) Alert.alert('Error al cargar usuarios',error.message); else setUsers((data??[]) as Profile[]);
  }
  async function loadPlans(id:string){
    const {data,error}=await supabase.from('training_plans').select('id,title,notes,week_start').eq('user_id',id).order('created_at',{ascending:false});
    if(error) Alert.alert('Error al cargar planes',error.message); else setPlans((data??[]) as Plan[]);
  }
  async function loadResponses(){
    const {data,error}=await supabase.from('private_feedback_responses').select('id,user_id,subject,answer,created_at').order('created_at',{ascending:false});
    if(error) Alert.alert('No se pudieron cargar respuestas',error.message); else setResponses((data??[]) as Feedback[]);
  }
  async function login(){
    if(!email.trim()||!password){Alert.alert('Completa tus datos','Escribe correo y contraseña.');return;}
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(error) Alert.alert('No se pudo iniciar sesión',error.message);
  }
  async function savePlan(){
    if(!selectedUser||!planTitle.trim()) return;
    const {error}=await supabase.from('training_plans').insert({user_id:selectedUser,title:planTitle.trim(),created_by:session?.user.id});
    if(error) Alert.alert('No se pudo guardar',error.message);
    else {setPlanTitle('');Alert.alert('Plan asignado','El plan quedó asociado al usuario.');}
  }
  async function submitPrivateResponse(){
    if(!formSubject.trim()||!formAnswer.trim()){Alert.alert('Completa el formulario','Escribe el tema y tu respuesta.');return;}
    const {error}=await supabase.from('private_feedback_responses').insert({user_id:profile?.id,subject:formSubject.trim(),answer:formAnswer.trim()});
    if(error) Alert.alert('No se pudo enviar',error.message);
    else {setFormSubject('');setFormAnswer('');Alert.alert('Respuesta enviada','Tu respuesta fue enviada de forma privada al administrador.');}
  }
  async function logSession(planId:string){
    const {error}=await supabase.from('training_logs').insert({user_id:profile?.id,plan_id:planId,completed:true,effort:Number(effort),notes:logNotes});
    if(error) Alert.alert('No se pudo guardar',error.message);
    else {setLogNotes('');Alert.alert('Registro guardado','Tu seguimiento quedó actualizado.');}
  }
  async function logout(){await supabase.auth.signOut();}
  function go(next:Screen){setScreen(next);}
  function headerTitle(){
    const names:Record<Screen,string>={inicio:'Inicio',entrenamiento:'Entrenamientos',alimentacion:'Alimentación',seguimiento:'Seguimiento',formularios:'Cuestionarios',progreso:'Mi progreso',perfil:'Mi perfil',usuarios:'Usuarios',respuestas:'Respuestas privadas'};
    return names[screen];
  }

  if(loading) return <SafeAreaView style={s.center}><ActivityIndicator color={C.lime}/></SafeAreaView>;
  if(!session) return <SafeAreaView style={s.safe}><StatusBar barStyle="light-content"/><ScrollView contentContainerStyle={[s.login,isWide&&s.loginWide]}>
    <View style={[s.loginCard,isWide&&s.loginCardWide]}>
      <Text style={s.brand}>FIT<Text style={{color:C.lime}}>CONTROL</Text></Text>
      <Text style={s.kicker}>TU PROCESO. TU SEGUIMIENTO.</Text>
      <Text style={s.h1}>Iniciar sesión</Text><Text style={s.muted}>Accede con las credenciales que te entregó el administrador.</Text>
      {!supabaseConfigured && <View style={s.configNotice}><Text style={s.configNoticeTitle}>Falta conectar la base de datos</Text><Text style={s.configNoticeText}>Configura las variables EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en el archivo .env para habilitar el inicio de sesión.</Text></View>}
      <Field label="Correo electrónico" value={email} onChangeText={setEmail} placeholder="tu@correo.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}/>
      <Field label="Contraseña" value={password} onChangeText={setPassword} placeholder="Tu contraseña" secureTextEntry/>
      <Action title="INGRESAR A FITCONTROL" onPress={login} disabled={!supabaseConfigured}/>
      <Text style={s.note}>Acceso privado por invitación. Las cuentas se crean desde el sistema administrativo; no hay registro público.</Text>
      <Text style={s.loginFooter}>FITCONTROL · ENTRENAMIENTO Y SEGUIMIENTO</Text>
    </View>
  </ScrollView></SafeAreaView>;

  if(!profile) return <SafeAreaView style={s.center}><ActivityIndicator color={C.lime}/><Text style={s.muted}>Cargando perfil…</Text></SafeAreaView>;

  const admin=profile.role==='admin';
  const nav: {id:Screen;icon:string;label:string}[] = admin
    ? [{id:'inicio',icon:'⌂',label:'Inicio'},{id:'usuarios',icon:'♙',label:'Usuarios'},{id:'respuestas',icon:'✉',label:'Respuestas'},{id:'perfil',icon:'●',label:'Perfil'}]
    : [{id:'inicio',icon:'⌂',label:'Inicio'},{id:'entrenamiento',icon:'◆',label:'Entrenar'},{id:'alimentacion',icon:'◈',label:'Comer'},{id:'seguimiento',icon:'✓',label:'Registro'},{id:'perfil',icon:'●',label:'Perfil'}];

  return <SafeAreaView style={s.safe}><StatusBar barStyle="light-content"/>
    <View style={[s.appShell,isWide&&s.appShellWide]}>
      {isWide && <View style={s.sidebar}>
        <View style={s.sidebarBrand}><Text style={s.brandSmall}>FIT<Text style={{color:C.lime}}>CONTROL</Text></Text><Text style={s.kicker}>{admin?'ADMINISTRACIÓN':'ESPACIO PERSONAL'}</Text></View>
        <Text style={s.sidebarLabel}>MENÚ PRINCIPAL</Text>
        {nav.map(n=><TouchableOpacity key={n.id} accessibilityRole="button" onPress={()=>go(n.id)} style={[s.sideNavItem,screen===n.id&&s.sideNavItemActive]}>
          <Text style={[s.sideNavIcon,screen===n.id&&{color:C.lime}]}>{n.icon}</Text><Text style={[s.sideNavText,screen===n.id&&{color:C.lime}]}>{n.label}</Text>
        </TouchableOpacity>)}
        <View style={{flex:1}}/>
        <View style={s.sidebarUser}><Text style={s.sidebarUserName}>{profile.full_name||'Mi cuenta'}</Text><Text style={s.sidebarUserRole}>{admin?'Administrador':'Usuario'}</Text></View>
        <TouchableOpacity accessibilityRole="button" onPress={logout} style={s.sideLogout}><Text style={s.logout}>CERRAR SESIÓN ↗</Text></TouchableOpacity>
      </View>}
      <View style={s.mainColumn}>
        <View style={s.top}><View><Text style={s.brandSmall}>{!isWide&&<>FIT<Text style={{color:C.lime}}>CONTROL</Text></>} {isWide?'PANEL':''}</Text><Text style={s.kicker}>{admin?'ADMINISTRACIÓN':'ESPACIO PERSONAL'}</Text></View>{!isWide&&<TouchableOpacity onPress={logout}><Text style={s.logout}>SALIR</Text></TouchableOpacity>}</View>
    <ScrollView contentContainerStyle={[s.body,isWide&&s.bodyWide]}>
      <Text style={s.pageTitle}>{headerTitle()}</Text>
      <Text style={s.muted}>Hola, {profile.full_name||'bienvenido'}</Text>

      {screen==='inicio' && (admin ? <>
        <View style={s.hero}><Text style={s.heroNum}>{users.length}</Text><Text style={s.heroLabel}>PERFILES REGISTRADOS</Text><Text style={s.heroDesc}>Administra usuarios, planes y respuestas desde un solo lugar.</Text></View>
        <View style={s.grid}>
          <Tile icon="♙" title="Usuarios" subtitle="Perfiles y asignaciones" onPress={()=>go('usuarios')}/>
          <Tile icon="✉" title="Respuestas" subtitle="Mensajes privados" onPress={()=>go('respuestas')}/>
          <Tile icon="◆" title="Planes" subtitle="Asignar entrenamientos" onPress={()=>go('usuarios')}/>
          <Tile icon="▤" title="Seguimiento" subtitle="Revisar registros" onPress={()=>go('respuestas')}/>
        </View>
      </> : <>
        <View style={s.hero}><Text style={s.heroNum}>{plans.length}</Text><Text style={s.heroLabel}>PLANES ACTIVOS</Text><Text style={s.heroDesc}>Consulta tus indicaciones y registra cada sesión.</Text></View>
        <View style={s.grid}>
          <Tile icon="◆" title="Entrenamientos" subtitle="Rutinas y ejercicios" onPress={()=>go('entrenamiento')}/>
          <Tile icon="◈" title="Alimentación" subtitle="Tus pautas y comidas" onPress={()=>go('alimentacion')}/>
          <Tile icon="✓" title="Seguimiento" subtitle="Registrar tu actividad" onPress={()=>go('seguimiento')}/>
          <Tile icon="✎" title="Cuestionarios" subtitle="Enviar respuestas privadas" onPress={()=>go('formularios')}/>
          <Tile icon="▥" title="Mi progreso" subtitle="Consultar tu evolución" onPress={()=>go('progreso')}/>
          <Tile icon="●" title="Mi perfil" subtitle="Tus datos de cuenta" onPress={()=>go('perfil')}/>
        </View>
      </>)}

      {screen==='usuarios' && admin && <>
        <Text style={s.section}>DIRECTORIO DE USUARIOS</Text>
        {users.map(u=><TouchableOpacity key={u.id} style={s.listRow} onPress={()=>setSelectedUser(u.id)}>
          <View style={{flex:1}}><Text style={s.itemTitle}>{u.full_name||'Usuario sin nombre'}</Text><Text style={s.small}>{u.role==='admin'?'Administrador':'Usuario'}</Text></View>
          <Text style={s.link}>{selectedUser===u.id?'SELECCIONADO':'SELECCIONAR →'}</Text>
        </TouchableOpacity>)}
        {selectedUser && <View style={s.card}><Text style={s.section}>ASIGNAR PLAN AL PERFIL</Text><Field value={planTitle} onChangeText={setPlanTitle} placeholder="Nombre del plan"/><Action title="GUARDAR Y ASIGNAR" onPress={savePlan}/></View>}
      </>}

      {screen==='respuestas' && admin && <>
        <Text style={s.section}>RESPUESTAS VISIBLES SOLO PARA ADMINISTRACIÓN</Text>
        {responses.length===0?<Text style={s.muted}>Aún no hay respuestas recibidas.</Text>:responses.map(r=><View key={r.id} style={s.card}>
          <Text style={s.itemTitle}>{r.subject}</Text><Text style={s.small}>Usuario: {r.user_id.slice(0,8)} · {new Date(r.created_at).toLocaleString()}</Text><Text style={s.answer}>{r.answer}</Text>
        </View>)}
        <Action title="ACTUALIZAR RESPUESTAS" onPress={loadResponses} secondary/>
      </>}

      {screen==='entrenamiento' && !admin && <>
        <Text style={s.section}>MIS PLANES</Text>
        {plans.length===0?<View style={s.card}><Text style={s.itemTitle}>Aún no tienes planes</Text><Text style={s.muted}>Cuando el administrador te asigne uno, aparecerá aquí.</Text></View>:plans.map(p=><View key={p.id} style={s.card}>
          <Text style={s.itemTitle}>{p.title}</Text>{!!p.notes&&<Text style={s.muted}>{p.notes}</Text>}
          <Field label="Observaciones de la sesión" value={logNotes} onChangeText={setLogNotes} placeholder="¿Cómo te fue? ¿Tuviste alguna dificultad?" multiline/>
          <Text style={s.label}>Esfuerzo percibido (1 a 10)</Text><View style={s.chips}>{['1','2','3','4','5','6','7','8','9','10'].map(v=><TouchableOpacity key={v} onPress={()=>setEffort(v)} style={[s.chip,effort===v&&s.chipOn]}><Text style={[s.chipText,effort===v&&{color:C.bg}]}>{v}</Text></TouchableOpacity>)}</View>
          <Action title="REGISTRAR SESIÓN REALIZADA" onPress={()=>logSession(p.id)}/>
        </View>)}
      </>}

      {screen==='alimentacion' && !admin && <View style={s.card}><Text style={s.itemTitle}>Mi alimentación</Text><Text style={s.muted}>Aquí se mostrarán tus pautas, horarios, ideas de comidas y preferencias cuando el administrador te asigne un plan.</Text><Text style={s.note}>Las recomendaciones generales no sustituyen la valoración de un profesional de nutrición.</Text></View>}

      {screen==='seguimiento' && !admin && <View style={s.card}><Text style={s.itemTitle}>Registro personal</Text><Text style={s.muted}>Registra tus observaciones desde cada entrenamiento. Tus registros quedan asociados a tu cuenta.</Text><Action title="IR A MIS ENTRENAMIENTOS" onPress={()=>go('entrenamiento')}/></View>}

      {screen==='formularios' && !admin && <View style={s.card}>
        <Text style={s.itemTitle}>Enviar una respuesta privada</Text><Text style={s.muted}>Solo el administrador podrá consultar el contenido que envíes aquí.</Text>
        <Field label="Tema" value={formSubject} onChangeText={setFormSubject} placeholder="Ej. Dificultad con mi rutina"/>
        <Field label="Tu respuesta u observación" value={formAnswer} onChangeText={setFormAnswer} placeholder="Escribe aquí..." multiline/>
        <Action title="ENVIAR AL ADMINISTRADOR" onPress={submitPrivateResponse}/>
      </View>}

      {screen==='progreso' && !admin && <View style={s.card}><Text style={s.itemTitle}>Mi progreso</Text><Text style={s.muted}>Tu historial de cumplimiento y evolución aparecerá aquí a medida que registres tus sesiones.</Text><Action title="VER ENTRENAMIENTOS" onPress={()=>go('entrenamiento')}/></View>}

      {screen==='perfil' && <View style={s.card}><Text style={s.itemTitle}>{profile.full_name||'Mi perfil'}</Text><Text style={s.muted}>{session.user.email}</Text><Text style={s.small}>Tipo de acceso: {admin?'Administrador':'Usuario'}</Text><Action title="CERRAR SESIÓN" onPress={logout} secondary/></View>}
    </ScrollView>
    {!isWide&&<View style={s.bottom}>{nav.map(n=><TouchableOpacity key={n.id} accessibilityRole="button" onPress={()=>go(n.id)} style={s.navItem}>
      <Text style={[s.navIcon,screen===n.id&&{color:C.lime}]}>{n.icon}</Text><Text style={[s.navLabel,screen===n.id&&{color:C.lime}]}>{n.label}</Text>
    </TouchableOpacity>)}</View>}
      </View>
    </View>
  </SafeAreaView>;
}

const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},appShell:{flex:1,flexDirection:'column'},appShellWide:{flexDirection:'row'},sidebar:{width:248,backgroundColor:'#0C1724',borderRightWidth:1,borderRightColor:C.line,paddingHorizontal:18,paddingTop:28,paddingBottom:18},sidebarBrand:{paddingBottom:28},sidebarLabel:{color:'#71849A',fontSize:9,fontWeight:'900',letterSpacing:1.5,marginBottom:12,marginTop:8},sideNavItem:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:13,paddingHorizontal:12,borderRadius:10,marginBottom:5},sideNavItemActive:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line},sideNavIcon:{fontSize:18,color:C.muted,width:22,textAlign:'center'},sideNavText:{color:C.muted,fontSize:13,fontWeight:'700'},sidebarUser:{borderTopWidth:1,borderTopColor:C.line,paddingTop:16,marginTop:16},sidebarUserName:{color:C.white,fontSize:13,fontWeight:'800'},sidebarUserRole:{color:C.muted,fontSize:10,marginTop:4},sideLogout:{paddingVertical:16},mainColumn:{flex:1,minWidth:0},center:{flex:1,backgroundColor:C.bg,alignItems:'center',justifyContent:'center',gap:12},
 login:{flexGrow:1,justifyContent:'center',alignItems:'center',padding:22},loginWide:{paddingVertical:48},loginCard:{width:'100%',maxWidth:520,backgroundColor:C.panel,borderRadius:22,padding:24,borderWidth:1,borderColor:C.line},loginCardWide:{padding:36},loginFooter:{color:'#71849A',fontSize:9,fontWeight:'800',letterSpacing:1,marginTop:28},configNotice:{backgroundColor:'#3A3020',borderColor:'#80632D',borderWidth:1,borderRadius:10,padding:12,marginTop:18},configNoticeTitle:{color:'#FFD27A',fontSize:12,fontWeight:'900'},configNoticeText:{color:'#E5D5B5',fontSize:11,lineHeight:17,marginTop:5},body:{padding:18,paddingBottom:30,width:'100%',maxWidth:1120,alignSelf:'center'},bodyWide:{padding:30,paddingBottom:48},
 top:{paddingHorizontal:22,paddingVertical:16,borderBottomWidth:1,borderBottomColor:C.line,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 brand:{color:C.white,fontSize:34,fontWeight:'900',letterSpacing:1},brandSmall:{color:C.white,fontSize:21,fontWeight:'900'},
 kicker:{color:C.lime,fontSize:9,fontWeight:'900',letterSpacing:1.4,marginTop:5},h1:{color:C.white,fontSize:28,fontWeight:'900',marginTop:34},
 pageTitle:{color:C.white,fontSize:26,fontWeight:'900',marginTop:8},muted:{color:C.muted,fontSize:13,lineHeight:20,marginTop:6},
 label:{color:C.muted,fontSize:11,fontWeight:'800',marginBottom:5},field:{backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:11,padding:13,color:C.white},
 action:{backgroundColor:C.lime,borderRadius:11,padding:15,alignItems:'center',marginTop:13},actionSecondary:{backgroundColor:'transparent',borderWidth:1,borderColor:C.lime},
 actionText:{color:C.bg,fontWeight:'900',fontSize:12,letterSpacing:.5},actionDisabled:{opacity:0.4},note:{color:'#8192A5',fontSize:11,lineHeight:17,marginTop:16},
 logout:{color:C.lime,fontWeight:'900',fontSize:11},hero:{backgroundColor:C.panel,borderRadius:16,padding:20,marginTop:20,borderLeftWidth:4,borderLeftColor:C.lime},
 heroNum:{color:C.white,fontSize:36,fontWeight:'900'},heroLabel:{color:C.lime,fontSize:10,fontWeight:'900',letterSpacing:1,marginTop:3},heroDesc:{color:C.muted,fontSize:12,marginTop:8},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:12,marginTop:18},tile:{width:'48%',flexGrow:1,maxWidth:360,minHeight:138,backgroundColor:C.panel,borderRadius:13,padding:13,borderWidth:1,borderColor:C.line},
 tileIcon:{fontSize:22,color:C.lime},tileTitle:{color:C.white,fontSize:13,fontWeight:'900',marginTop:8},tileSub:{color:C.muted,fontSize:10,marginTop:4},tileGo:{color:C.lime,fontSize:9,fontWeight:'900',marginTop:10},
 section:{color:C.lime,fontSize:11,fontWeight:'900',letterSpacing:1,marginTop:22,marginBottom:9},
 listRow:{backgroundColor:C.panel,borderRadius:11,padding:14,marginBottom:8,flexDirection:'row',alignItems:'center'},
 link:{color:C.lime,fontSize:9,fontWeight:'900'},itemTitle:{color:C.white,fontSize:15,fontWeight:'900'},small:{color:C.muted,fontSize:10,marginTop:5},
 card:{backgroundColor:C.panel,borderRadius:14,padding:15,marginTop:10},answer:{color:C.white,fontSize:13,lineHeight:20,marginTop:12},
 chips:{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:8},chip:{paddingVertical:8,paddingHorizontal:11,borderRadius:8,backgroundColor:C.panel2},chipOn:{backgroundColor:C.lime},
 chipText:{color:C.white,fontWeight:'800'},bottom:{flexDirection:'row',justifyContent:'space-around',paddingVertical:9,paddingBottom:12,backgroundColor:'#0C1724',borderTopWidth:1,borderTopColor:C.line},
 navItem:{alignItems:'center',minWidth:48},navIcon:{fontSize:18,color:C.muted},navLabel:{fontSize:9,color:C.muted,fontWeight:'800',marginTop:3}
});
