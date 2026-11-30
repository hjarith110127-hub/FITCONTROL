import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, SafeAreaView, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions
} from 'react-native';
import { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './src/lib/supabase';

type FitnessLevel = 'leve' | 'moderado' | 'fuerte' | 'atleta';
type Profile = {
  id: string;
  full_name: string | null;
  role: 'admin' | 'user';
  age?: number | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  medical_condition?: string | null;
  fitness_level?: FitnessLevel | null;
};
type Feedback = { id: string; user_id: string; subject: string; answer: string; created_at: string };
type TrainingLog = { id: string; user_id: string; completed: boolean; effort: number | null; notes: string | null; created_at: string };
type Screen = 'inicio' | 'entrenamiento' | 'alimentacion' | 'seguimiento' | 'seguridad' | 'perfil' | 'usuarios' | 'respuestas';

const C = {
  bg: '#09111E',
  panel: '#122033',
  panel2: '#1A2D46',
  card: '#16263C',
  lime: '#B7F34A',
  cyan: '#38BDF8',
  amber: '#FBBF24',
  danger: '#F87171',
  white: '#FFFFFF',
  muted: '#94A3B8',
  line: '#263B56'
};

const LEVEL_INFO: Record<FitnessLevel, {
  label: string;
  badge: string;
  desc: string;
  rounds: string;
  rest: string;
  repMult: number;
  secMult: number;
  color: string;
}> = {
  leve: {
    label: 'Leve (Principiante)',
    badge: 'NIVEL LEVE · SIN EQUIPO',
    desc: 'Movimientos suaves y controlados. Ideal para iniciar o si hay limitaciones físicas.',
    rounds: '1 a 2 vueltas',
    rest: '45 seg de descanso',
    repMult: 1,
    secMult: 1,
    color: '#4ADE80'
  },
  moderado: {
    label: 'Moderado (Base)',
    badge: 'NIVEL MODERADO · CONTROL',
    desc: 'Ritmo constante buscando mejorar resistencia, estabilidad y postura.',
    rounds: '2 a 3 vueltas',
    rest: '35 seg de descanso',
    repMult: 1.4,
    secMult: 1.3,
    color: '#38BDF8'
  },
  fuerte: {
    label: 'Fuerte (Intermedio)',
    badge: 'NIVEL FUERTE · INTENSIDAD',
    desc: 'Mayor volumen de trabajo y control muscular con pausas más cortas.',
    rounds: '3 a 4 vueltas',
    rest: '25 seg de descanso',
    repMult: 1.8,
    secMult: 1.6,
    color: '#FBBF24'
  },
  atleta: {
    label: 'Atleta (Avanzado)',
    badge: 'NIVEL ATLETA · ALTO RENDIMIENTO',
    desc: 'Máxima exigencia técnica, resistencia cardiovascular y control corporal total.',
    rounds: '4 a 5 vueltas',
    rest: '15–20 seg de descanso',
    repMult: 2.3,
    secMult: 2,
    color: '#F87171'
  }
};

const WEEKLY_SCHEDULE = [
  { day: 'Lunes', title: 'Sesión A: Movilidad y tren superior', duration: '20–25 min', sessionKey: 'A' },
  { day: 'Martes', title: 'Recuperación activa (Caminata suave)', duration: '10–20 min', sessionKey: null },
  { day: 'Miércoles', title: 'Sesión B: Piernas y estabilidad', duration: '20–25 min', sessionKey: 'B' },
  { day: 'Jueves', title: 'Recuperación activa (Movilidad articular)', duration: '10–15 min', sessionKey: null },
  { day: 'Viernes', title: 'Sesión C: Coordinación y cuerpo completo', duration: '20–25 min', sessionKey: 'C' },
  { day: 'Sábado', title: 'Actividad recreativa opcional (Bailar / Caminar)', duration: '10–20 min', sessionKey: null },
  { day: 'Domingo', title: 'Descanso total (No requiere recuperar pendientes)', duration: 'Libre', sessionKey: null }
];

const WARMUP = [
  'Marcha suave en el mismo lugar — 1 minuto',
  'Círculos de hombros hacia adelante y atrás — 30 segundos',
  'Movilidad circular de tobillos — 30 segundos',
  'Pasos laterales suaves sin impacto — 1 minuto',
  'Movilidad suave de cadera — 30 segundos',
  'Marcha tranquila y respiración nasal natural — 1 minuto'
];

const COOLDOWN = [
  'Caminar lentamente bajando pulsaciones — 1 minuto',
  'Estiramiento suave de pantorrillas — 20 segundos por lado',
  'Movilidad relajada de hombros — 30 segundos',
  'Estiramiento cómodo de brazos y pecho — 20 segundos',
  'Respiración profunda y relajación total — 1 minuto'
];

const SESSIONS_DATA: Record<'A' | 'B' | 'C', {
  title: string;
  goal: string;
  banner: string;
  exercises: {
    name: string;
    baseReps?: number;
    unit?: string;
    baseSecs?: number;
    technique: string;
    alternative: string;
    image: string;
  }[];
}> = {
  A: {
    title: 'Sesión A — Movilidad y tren superior',
    goal: 'Practicar movimientos controlados de brazos, hombros y zona media sin impacto.',
    banner: 'https://unsplash.com',
    exercises: [
      {
        name: 'Flexiones contra la pared',
        baseReps: 8,
        unit: 'repeticiones',
        technique: 'Apoya las manos en la pared a la altura del pecho, mantén el abdomen firme, flexiona los codos y acerca el pecho suavemente.',
        alternative: 'Realiza un recorrido más corto o acércate un poco más a la pared.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Deslizamientos de brazos en la pared',
        baseReps: 8,
        unit: 'repeticiones',
        technique: 'Apoya la espalda cómodamente contra la pared y desliza los brazos hacia arriba en forma de "V" solo hasta donde sea cómodo.',
        alternative: 'Haz el movimiento sin elevar tanto los brazos si sientes tensión en los hombros.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Bird-dog (Equilibrio en cuatro apoyos)',
        baseReps: 6,
        unit: 'por lado',
        technique: 'En cuatro apoyos sobre colchoneta, extiende brazo derecho y pierna izquierda manteniendo la espalda recta y estable.',
        alternative: 'Extiende únicamente un brazo o una pierna a la vez apoyando el otro.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Retracción de escápulas de pie',
        baseReps: 10,
        unit: 'repeticiones',
        technique: 'De pie con postura erguida, junta suavemente los omóplatos atrás sin encoger ni subir los hombros hacia las orejas.',
        alternative: 'Realízalo sentado en una silla con respaldo recto.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Marcha alternando elevación de rodillas',
        baseSecs: 40,
        technique: 'Eleva una rodilla y luego la otra de forma controlada, acompañando con los brazos y sin saltar.',
        alternative: 'Levanta menos los pies o sujétate ligeramente del respaldo de una silla.',
        image: 'https://unsplash.com'
      }
    ]
  },
  B: {
    title: 'Sesión B — Piernas y estabilidad',
    goal: 'Fortalecer miembros inferiores y mejorar el control del equilibrio articular.',
    banner: 'https://unsplash.com',
    exercises: [
      {
        name: 'Sentadilla de recorrido corto',
        baseReps: 8,
        unit: 'repeticiones',
        technique: 'Lleva la cadera ligeramente hacia atrás como si fueras a sentarte y flexiona las rodillas sin forzar ni despegar talones.',
        alternative: 'Usa una silla detrás como referencia de seguridad y reduce la profundidad.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Elevación lateral de pierna',
        baseReps: 8,
        unit: 'por lado',
        technique: 'De pie, eleva una pierna hacia el costado manteniendo el tronco erguido sin inclinarte hacia el lado contrario.',
        alternative: 'Levanta la pierna solo unos centímetros del suelo o apóyate en una pared.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Puente de glúteos',
        baseReps: 10,
        unit: 'repeticiones',
        technique: 'Acostado boca arriba con rodillas flexionadas y pies apoyados, eleva la pelvis suavemente alineando rodillas y hombros.',
        alternative: 'Realiza una elevación parcial de pocos centímetros controlando la bajada.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Elevación de talones',
        baseReps: 10,
        unit: 'repeticiones',
        technique: 'Sube lentamente quedando en punta de pies, sostén un segundo arriba y baja de forma controlada.',
        alternative: 'Realiza menos repeticiones o apoya las manos suavemente sobre una mesa.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Equilibrio con apoyo cercano',
        baseSecs: 15,
        technique: 'Mantente sobre un solo pie cerca de una pared o silla, mirando un punto fijo al frente (cambiar de pierna al terminar).',
        alternative: 'Deja ambos pies apoyados en línea (uno delante del otro) y traslada el peso suavemente.',
        image: 'https://unsplash.com'
      }
    ]
  },
  C: {
    title: 'Sesión C — Coordinación y cuerpo completo',
    goal: 'Integrar movimientos sencillos de brazos y piernas mejorando la coordinación general.',
    banner: 'https://unsplash.com',
    exercises: [
      {
        name: 'Marcha con movimiento alternado de brazos',
        baseSecs: 45,
        technique: 'Coordina brazo derecho con pierna izquierda y viceversa a un ritmo fluido y constante.',
        alternative: 'Realiza la marcha más lentamente enfocándote primero en las piernas.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Paso lateral y regreso',
        baseReps: 10,
        unit: 'por lado',
        technique: 'Da un paso amplio hacia un lado, junta los pies con control y regresa al centro.',
        alternative: 'Haz pasos más cortos y mantén las rodillas ligeramente semiflexionadas.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Toques alternos hacia atrás',
        baseReps: 8,
        unit: 'por lado',
        technique: 'Lleva la punta de un pie hacia atrás tocando suavemente el suelo y regresa sin perder estabilidad.',
        alternative: 'Acorta el desplazamiento hacia atrás.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Flexiones contra la pared (Controladas)',
        baseReps: 8,
        unit: 'repeticiones',
        technique: 'Conserva el tronco completamente alineado como una tabla y controla tanto la bajada como el empuje.',
        alternative: 'Reduce el recorrido de flexión de los codos.',
        image: 'https://unsplash.com'
      },
      {
        name: 'Dead bug con movimiento alternado de talones',
        baseReps: 6,
        unit: 'por lado',
        technique: 'Acostado boca arriba con rodillas flexionadas, baja un talón suavemente hacia el suelo manteniendo la zona lumbar apoyada.',
        alternative: 'Mueve una pierna cada vez con menor recorrido.',
        image: 'https://unsplash.com'
      }
    ]
  }
};

const MEALS_DATA = [
  {
    meal: 'Desayuno',
    time: '7:00 AM – 8:30 AM',
    main: 'Arepa con huevo y porción de papaya fresca',
    option2: 'Alternativa: Avena en hojuelas con leche y banano',
    image: 'https://unsplash.com'
  },
  {
    meal: 'Almuerzo',
    time: '12:30 PM – 2:00 PM',
    main: 'Arroz, lentejas, pollo o huevo, ensalada de verduras y aguacate',
    option2: 'Equilibrio natural sin necesidad de pesar ni contar calorías',
    image: 'https://unsplash.com'
  },
  {
    meal: 'Merienda',
    time: '4:00 PM – 5:00 PM',
    main: 'Yogur natural con fruta picada',
    option2: 'Alternativa: Queso con pan o fruta con frutos secos (si se toleran)',
    image: 'https://unsplash.com'
  },
  {
    meal: 'Cena',
    time: '7:00 PM – 8:30 PM',
    main: 'Sopa casera de verduras con papa y huevo',
    option2: 'Alternativa: Arroz suave con verduras salteadas y pescado',
    image: 'https://unsplash.com'
  }
];

const SAFETY_RULES = [
  'Evitar movimientos bruscos, rebotes y esfuerzos máximos.',
  'Descansar siempre que sea necesario entre ejercicios o series.',
  'Si aparece dolor agudo, mareo, falta de aire inusual o malestar, detener la sesión de inmediato.',
  'Comunicar cualquier síntoma a un adulto responsable y a un profesional de salud antes de retomar.',
  'Si existe alguna indicación médica o limitación física conocida, adaptar el recorrido del ejercicio.'
];

function Action({ title, onPress, secondary = false, disabled = false }: any) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        s.action,
        secondary && s.actionSecondary,
        disabled && s.actionDisabled
      ]}
    >
      <Text style={[s.actionText, secondary && { color: C.lime }]}>{title}</Text>
    </TouchableOpacity>
  );
}

function Field({ label, value, onChangeText, placeholder, multiline = false, secureTextEntry = false, keyboardType = 'default', autoCapitalize = 'sentences' }: any) {
  return (
    <View style={{ marginTop: 12 }}>
      {!!label && <Text style={s.label}>{label}</Text>}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={C.muted}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={[s.field, multiline && { minHeight: 88, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

export default function App() {
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [ageInput, setAgeInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [conditionInput, setConditionInput] = useState('');
  const [levelInput, setLevelInput] = useState<FitnessLevel>('leve');
  const [savingOnboarding, setSavingOnboarding] = useState(false);

  const [screen, setScreen] = useState<Screen>('inicio');
  const [activeSessionTab, setActiveSessionTab] = useState<'A' | 'B' | 'C'>('A');
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});
  const [selectedDay, setSelectedDay] = useState('Lunes — Sesión A');
  const [effortLabel, setEffortLabel] = useState<'Suave' | 'Moderado' | 'Exigente'>('Suave');
  const [discomfortNotes, setDiscomfortNotes] = useState('');
  const [generalNotes, setGeneralNotes] = useState('');

  const [users, setUsers] = useState<Profile[]>([]);
  const [responses, setResponses] = useState<Feedback[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) loadProfile(session.user.id);
    else {
      setProfile(null);
      setUsers([]);
      setResponses([]);
      setScreen('inicio');
    }
  }, [session?.user.id]);

  useEffect(() => {
    if (!profile) return;
    if (profile.fitness_level) setLevelInput(profile.fitness_level);
    if (profile.age) setAgeInput(String(profile.age));
    if (profile.weight_kg) setWeightInput(String(profile.weight_kg));
    if (profile.height_cm) setHeightInput(String(profile.height_cm));
    if (profile.medical_condition) setConditionInput(profile.medical_condition);
    if (profile.full_name) setFullName(profile.full_name);

    if (profile.role === 'admin') {
      loadAdminData();
    }
  }, [profile?.id, profile?.role]);

  async function loadProfile(id: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id,full_name,role,age,weight_kg,height_cm,medical_condition,fitness_level')
      .eq('id', id)
      .single();
    if (error) Alert.alert('Error de perfil', error.message);
    else setProfile(data as Profile);
  }

  async function loadAdminData() {
    const [uRes, fRes] = await Promise.all([
      supabase.from('profiles').select('id,full_name,role,age,weight_kg,height_cm,medical_condition,fitness_level').order('created_at', { ascending: false }),
      supabase.from('private_feedback_responses').select('id,user_id,subject,answer,created_at').order('created_at', { ascending: false })
    ]);
    if (uRes.data) setUsers(uRes.data as Profile[]);
    if (fRes.data) setResponses(fRes.data as Feedback[]);
  }

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert('Faltan datos', 'Escribe tu correo electrónico y contraseña.');
      return;
    }
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setAuthBusy(false);
    if (error) Alert.alert('No se pudo iniciar sesión', error.message);
  }

  async function handleRegister() {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      Alert.alert('Verifica tus datos', 'Escribe tu nombre completo, un correo válido y una contraseña de mínimo 6 caracteres.');
      return;
    }
    setAuthBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } }
    });
    setAuthBusy(false);
    if (error) {
      Alert.alert('Error al registrarte', error.message);
    } else if (data.session) {
      Alert.alert('¡Cuenta creada!', 'Ahora completa tus datos físicos para personalizar tu plan automático.');
    } else {
      Alert.alert('Cuenta creada', 'Ya puedes iniciar sesión con tu correo y contraseña.');
      setAuthMode('login');
    }
  }

  async function saveBiometrics() {
    const age = Number(ageInput);
    const weight = Number(weightInput.replace(',', '.'));
    const height = Number(heightInput.replace(',', '.'));
    if (!age || !weight || !height) {
      Alert.alert('Completa tus medidas', 'Por favor ingresa tu edad, peso en kg y talla en cm.');
      return;
    }
    setSavingOnboarding(true);
    const payload = {
      full_name: fullName.trim() || profile?.full_name || 'Usuario FitControl',
      age,
      weight_kg: weight,
      height_cm: height,
      medical_condition: conditionInput.trim() || 'Ninguna reportada',
      fitness_level: levelInput
    };
    const { error } = await supabase.from('profiles').update(payload).eq('id', profile!.id);
    setSavingOnboarding(false);
    if (error) {
      Alert.alert('No se pudo guardar', error.message);
    } else {
      setProfile({ ...profile!, ...payload });
      Alert.alert('¡Plan automatizado listo!', 'Tu rutina, cargas y recomendaciones ya están ajustadas a tu perfil.');
    }
  }

  async function changeLevelLive(newLevel: FitnessLevel) {
    setLevelInput(newLevel);
    if (!profile) return;
    await supabase.from('profiles').update({ fitness_level: newLevel }).eq('id', profile.id);
    setProfile({ ...profile, fitness_level: newLevel });
  }

  async function submitDailyTracking() {
    if (!profile) return;
    const doneCount = Object.values(completedExercises).filter(Boolean).length;
    const effortScore = effortLabel === 'Suave' ? 3 : effortLabel === 'Moderado' ? 6 : 9;
    const summaryText = `Día: ${selectedDay} | Ejercicios completados: ${doneCount} | Esfuerzo: ${effortLabel} | Molestias: ${discomfortNotes.trim() || 'Ninguna'} | Obs: ${generalNotes.trim() || 'Sin observaciones'}`;

    const [logRes] = await Promise.all([
      supabase.from('training_logs').insert({
        user_id: profile.id,
        completed: doneCount > 0,
        effort: effortScore,
        notes: summaryText
      }),
      supabase.from('private_feedback_responses').insert({
        user_id: profile.id,
        subject: `Ficha diaria: ${selectedDay} (${effortLabel})`,
        answer: summaryText
      })
    ]);

    if (logRes.error) {
      Alert.alert('Error al guardar', logRes.error.message);
    } else {
      setDiscomfortNotes('');
      setGeneralNotes('');
      Alert.alert('¡Ficha diaria guardada!', 'Tu progreso y sensaciones quedaron registrados en tu historial.');
    }
  }

  function calcBMI(weight?: number | null, height?: number | null) {
    if (!weight || !height) return null;
    const m = height / 100;
    const bmi = weight / (m * m);
    let cat = 'Peso saludable';
    if (bmi < 18.5) cat = 'Bajo peso';
    else if (bmi >= 25 && bmi < 30) cat = 'Sobrepeso leve';
    else if (bmi >= 30) cat = 'Obesidad (priorizar bajo impacto)';
    return `${bmi.toFixed(1)} (${cat})`;
  }

  if (loading) {
    return (
      <SafeAreaView style={s.center}>
        <ActivityIndicator size="large" color={C.lime} />
        <Text style={[s.muted, { marginTop: 12 }]}>Cargando FITCONTROL...</Text>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={s.safe}>
        <StatusBar barStyle="light-content" />
        <ScrollView contentContainerStyle={[s.loginWrap, isWide && s.loginWrapWide]}>
          <View style={[s.loginCard, isWide && s.loginCardWide]}>
            <Image
              source={{ uri: 'https://unsplash.com' }}
              style={s.heroImg}
            />
            <View style={{ padding: 22 }}>
              <View style={s.badgeRow}>
                <Text style={s.badgeText}>PLATAFORMA AUTOMATIZADA DE SALUD Y ENTRENAMIENTO</Text>
              </View>
              <Text style={s.brand}>FIT<Text style={{ color: C.lime }}>CONTROL</Text></Text>
              <Text style={s.kicker}>TU PROCESO. TU SEGUIMIENTO. TU SEGURIDAD.</Text>

              <View style={s.switchRow}>
                <TouchableOpacity
                  onPress={() => setAuthMode('login')}
                  style={[s.switchBtn, authMode === 'login' && s.switchBtnActive]}
                >
                  <Text style={[s.switchText, authMode === 'login' && s.switchTextActive]}>Iniciar sesión</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setAuthMode('register')}
                  style={[s.switchBtn, authMode === 'register' && s.switchBtnActive]}
                >
                  <Text style={[s.switchText, authMode === 'register' && s.switchTextActive]}>Crear cuenta nueva</Text>
                </TouchableOpacity>
              </View>

              {!supabaseConfigured && (
                <View style={s.alertBox}>
                  <Text style={s.alertTitle}>Falta conectar Supabase</Text>
                  <Text style={s.alertText}>Verifica las variables EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY.</Text>
                </View>
              )}

              {authMode === 'register' && (
                <Field
                  label="Nombre completo"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Ej. Carlos Pérez"
                />
              )}
              <Field
                label="Correo electrónico"
                value={email}
                onChangeText={setEmail}
                placeholder="tu@correo.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Field
                label="Contraseña (mínimo 6 caracteres)"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry
                autoCapitalize="none"
              />

              <View style={{ marginTop: 20 }}>
                <Action
                  title={authBusy ? 'Procesando...' : authMode === 'login' ? 'ENTRAR A FITCONTROL' : 'CREAR MI CUENTA Y EMPEZAR'}
                  onPress={authMode === 'login' ? handleLogin : handleRegister}
                  disabled={authBusy}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const needsOnboarding = profile && profile.role !== 'admin' && (!profile.age || !profile.weight_kg || !profile.height_cm);
  if (needsOnboarding) {
    return (
      <SafeAreaView style={s.safe}>
        <StatusBar barStyle="light-content" />
        <ScrollView contentContainerStyle={s.container}>
          <View style={s.card}>
            <Text style={s.badgeText}>PASO ÚNICO DE PERSONALIZACIÓN AUTOMÁTICA</Text>
            <Text style={s.h1}>Configura tu perfil físico</Text>
            <Text style={s.muted}>
              Con estos datos FITCONTROL ajustará automáticamente las series, repeticiones, tiempos y alertas de seguridad para ti.
            </Text>

            <Field label="Tu nombre completo" value={fullName} onChangeText={setFullName} placeholder="Ej. Laura Gómez" />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Field label="Edad (años)" value={ageInput} onChangeText={setAgeInput} placeholder="Ej. 32" keyboardType="numeric" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Peso (kg)" value={weightInput} onChangeText={setWeightInput} placeholder="Ej. 72" keyboardType="numeric" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Talla (cm)" value={heightInput} onChangeText={setHeightInput} placeholder="Ej. 168" keyboardType="numeric" />
              </View>
            </View>

            <Field
              label="¿Tienes alguna condición física, lesión o indicación médica?"
              value={conditionInput}
              onChangeText={setConditionInput}
              placeholder="Ej. Dolor lumbar leve, hipertensión controlada, o escribe 'Ninguna'"
              multiline
            />

            <Text style={[s.label, { marginTop: 16 }]}>Selecciona tu nivel de ejecución actual:</Text>
            {(['leve', 'moderado', 'fuerte', 'atleta'] as FitnessLevel).map((lvl) => {
              const active = levelInput === lvl;
              return (
                <TouchableOpacity
                  key={lvl}
                  onPress={() => setLevelInput(lvl)}
                  style={[s.levelOption, active && { borderColor: C.lime, backgroundColor: '#1E334D' }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: active ? C.lime : C.white, fontWeight: '800', fontSize: 15 }}>
                      {LEVEL_INFO[lvl].label}
                    </Text>
                    <Text style={{ color: LEVEL_INFO[lvl].color, fontSize: 11, fontWeight: '700' }}>
                      {LEVEL_INFO[lvl].rounds}
                    </Text>
                  </View>
                  <Text style={[s.muted, { fontSize: 12, marginTop: 4 }]}>{LEVEL_INFO[lvl].desc}</Text>
                </TouchableOpacity>
              );
            })}

            <View style={{ marginTop: 20 }}>
              <Action
                title={savingOnboarding ? 'Generando tu plan...' : 'GENERAR MI PLAN AUTOMÁTICO'}
                onPress={saveBiometrics}
                disabled={savingOnboarding}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const currentLevel: FitnessLevel = (profile?.fitness_level as FitnessLevel) || 'leve';
  const lvlSpec = LEVEL_INFO[currentLevel];
  const isAdmin = profile?.role === 'admin';

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" />

      <View style={s.topBar}>
        <View>
          <Text style={s.brandSmall}>FIT<Text style={{ color: C.lime }}>CONTROL</Text></Text>
          <Text style={{ color: C.muted, fontSize: 11 }}>
            {isAdmin ? 'PANEL DE ADMINISTRADOR' : `${profile?.full_name || 'Deportista'} · ${lvlSpec.badge}`}
          </Text>
        </View>
        <TouchableOpacity onPress={() => supabase.auth.signOut()} style={s.logoutBtn}>
          <Text style={{ color: C.white, fontSize: 12, fontWeight: '700' }}>Salir</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.navScroll} contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}>
        {(isAdmin
          ? [
              { id: 'inicio', label: '🏠 Resumen' },
              { id: 'usuarios', label: `👥 Usuarios (${users.length})` },
              { id: 'respuestas', label: `📋 Reportes (${responses.length})` },
              { id: 'entrenamiento', label: '🏋️ Vista Rutinas' },
              { id: 'alimentacion', label: '🥗 Vista Nutrición' }
            ]
          : [
              { id: 'inicio', label: '📅 Semana' },
              { id: 'entrenamiento', label: '🏋️ Entrenos' },
              { id: 'alimentacion', label: '🥗 Alimentación' },
              { id: 'seguimiento', label: '✅ Ficha Diaria' },
              { id: 'seguridad', label: '🛡️ Seguridad' },
              { id: 'perfil', label: '👤 Mi Perfil' }
            ]
        ).map((tab) => {
          const active = screen === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setScreen(tab.id as Screen)}
              style={[s.navPill, active && s.navPillActive]}
            >
              <Text style={[s.navText, active && s.navTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={s.container}>
        <TouchableOpacity onPress={() => setScreen('seguridad')} style={s.safetyBanner}>
          <Text style={{ color: C.amber, fontWeight: '800', fontSize: 13 }}>
            🛡️ LA SEGURIDAD ESTÁ PRIMERO — Toca para ver protocolo
          </Text>
          <Text style={{ color: C.white, fontSize: 12, marginTop: 2 }}>
            Evita movimientos bruscos. Si sientes dolor, mareo o falta de aire, detente de inmediato.
          </Text>
        </TouchableOpacity>

        {screen === 'inicio' && (
          <View>
            <View style={s.card}>
              <Text style={s.badgeText}>PLAN SEMANAL AUTOMATIZADO</Text>
              <Text style={s.h1}>Distribución de tu semana</Text>
              <Text style={s.muted}>
                Objetivo general: desarrollar familiaridad con movimientos básicos, coordinación y control corporal, priorizando la comodidad, la técnica y el disfrute.
              </Text>

              <Text style={[s.label, { marginTop: 14 }]}>Nivel de ejecución activo (ajusta cargas automáticamente):</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {(['leve', 'moderado', 'fuerte', 'atleta'] as FitnessLevel).map((lvl) => (
                  <TouchableOpacity
                    key={lvl}
                    onPress={() => changeLevelLive(lvl)}
                    style={[
                      s.miniPill,
                      currentLevel === lvl && { backgroundColor: C.lime, borderColor: C.lime }
                    ]}
                  >
                    <Text style={{ color: currentLevel === lvl ? C.bg : C.white, fontWeight: '800', fontSize: 12, textTransform: 'uppercase' }}>
                      {lvl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ color: lvlSpec.color, fontSize: 12, fontWeight: '700', marginTop: 8 }}>
                • {lvlSpec.rounds} por sesión · {lvlSpec.rest}
              </Text>
            </View>

            {WEEKLY_SCHEDULE.map((item) => (
              <View key={item.day} style={s.dayCard}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ color: C.lime, fontWeight: '900', fontSize: 15 }}>{item.day}</Text>
                    <Text style={s.durationTag}>{item.duration}</Text>
                  </View>
                  <Text style={{ color: C.white, fontWeight: '700', fontSize: 15, marginTop: 4 }}>{item.title}</Text>
                </View>
                {item.sessionKey && (
                  <TouchableOpacity
                    onPress={() => {
                      setActiveSessionTab(item.sessionKey as 'A' | 'B' | 'C');
                      setScreen('entrenamiento');
                    }}
                    style={s.openSessionBtn}
                  >
                    <Text style={{ color: C.bg, fontWeight: '900', fontSize: 12 }}>VER SESIÓN →</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <View style={s.card}>
              <Text style={s.h2}>Recuperación activa y descanso</Text>
              <Text style={s.bullet}>• Martes: caminata tranquila de 10–20 min y movilidad suave.</Text>
              <Text style={s.bullet}>• Jueves: movimientos cómodos de hombros, tobillos y cadera (10–15 min).</Text>
              <Text style={s.bullet}>• Sábado: actividad recreativa opcional (bailar suavemente o caminar).</Text>
              <Text style={s.bullet}>• Domingo: descanso total. No es necesario recuperar actividades pendientes.</Text>
            </View>
          </View>
        )}

        {screen === 'entrenamiento' && (
          <View>
            <View style={s.switchRow}>
              {(['A', 'B', 'C'] as ('A' | 'B' | 'C')[]).map((key) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => setActiveSessionTab(key)}
                  style={[s.switchBtn, activeSessionTab === key && s.switchBtnActive]}
                >
                  <Text style={[s.switchText, activeSessionTab === key && s.switchTextActive]}>
                    Sesión {key}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={s.card}>
              <Text style={s.badgeText}>ANTES DE EMPEZAR · 4–5 MINUTOS</Text>
              <Text style={s.h2}>Calentamiento obligatorio</Text>
              {WARMUP.map((w, i) => (
                <Text key={i} style={s.bullet}>• {w}</Text>
              ))}
            </View>

            <View style={s.card}>
              <Image source={{ uri: SESSIONS_DATA[activeSessionTab].banner }} style={s.sessionBanner} />
              <Text style={[s.badgeText, { marginTop: 12 }]}>{lvlSpec.badge}</Text>
              <Text style={s.h1}>{SESSIONS_DATA[activeSessionTab].title}</Text>
              <Text style={s.muted}>{SESSIONS_DATA[activeSessionTab].goal}</Text>
              <View style={s.doseBox}>
                <Text style={{ color: C.lime, fontWeight: '800', fontSize: 13 }}>
                  📊 Prescripción para tu nivel ({currentLevel.toUpperCase()}):
                </Text>
                <Text style={{ color: C.white, fontSize: 13, marginTop: 3 }}>
                  Realizar <Text style={{ fontWeight: '900' }}>{lvlSpec.rounds}</Text> · Descansar <Text style={{ fontWeight: '900' }}>{lvlSpec.rest}</Text> entre ejercicios.
                </Text>
              </View>
            </View>

            {SESSIONS_DATA[activeSessionTab].exercises.map((ex, idx) => {
              const exKey = `${activeSessionTab}-${idx}`;
              const isDone = !!completedExercises[exKey];
              const doseText = ex.baseReps
                ? `${Math.round(ex.baseReps * lvlSpec.repMult)} ${ex.unit}`
                : `${Math.round((ex.baseSecs || 30) * lvlSpec.secMult)} segundos`;

              return (
                <View key={exKey} style={[s.exerciseCard, isDone && { borderColor: C.lime }]}>
                  <Image source={{ uri: ex.image }} style={s.exerciseImg} />
                  <View style={{ padding: 16 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: C.lime, fontWeight: '900', fontSize: 12 }}>EJERCICIO {idx + 1}</Text>
                      <View style={s.dosePill}>
                        <Text style={{ color: C.bg, fontWeight: '900', fontSize: 12 }}>
                          {lvlSpec.rounds} × {doseText}
                        </Text>
                      </View>
                    </View>

                    <Text style={[s.h2, { marginTop: 6 }]}>{ex.name}</Text>

                    <Text style={s.techLabel}>✅ Cómo hacerlo (Técnica):</Text>
                    <Text style={s.muted}>{ex.technique}</Text>

                    <Text style={[s.techLabel, { color: C.cyan, marginTop: 8 }]}>🔄 Alternativa más suave:</Text>
                    <Text style={s.muted}>{ex.alternative}</Text>

                    <TouchableOpacity
                      onPress={() => setCompletedExercises({ ...completedExercises, [exKey]: !isDone })}
                      style={[s.checkBtn, isDone && { backgroundColor: C.lime }]}
                    >
                      <Text style={{ color: isDone ? C.bg : C.white, fontWeight: '900', fontSize: 13 }}>
                        {isDone ? '✓ EJERCICIO COMPLETADO' : 'MARCAR COMO REALIZADO'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            <View style={s.card}>
              <Text style={s.badgeText}>AL FINALIZAR · 3–4 MINUTOS</Text>
              <Text style={s.h2}>Vuelta a la calma</Text>
              {COOLDOWN.map((c, i) => (
                <Text key={i} style={s.bullet}>• {c}</Text>
              ))}
              <Text style={{ color: C.amber, fontSize: 12, marginTop: 8, fontWeight: '700' }}>
                Importante: No rebotes ni fuerces los estiramientos.
              </Text>
            </View>
          </View>
        )}

        {screen === 'alimentacion' && (
          <View>
            <View style={s.card}>
              <Text style={s.badgeText}>NUTRICIÓN REAL SIN ESTRÉS</Text>
              <Text style={s.h1}>Alimentación equilibrada y flexible</Text>
              <Text style={s.muted}>
                La alimentación debe ser variada y suficiente para acompañar tus actividades cotidianas. No hace falta contar calorías, eliminar alimentos ni imponer horarios rígidos.
              </Text>
            </View>

            {MEALS_DATA.map((m) => (
              <View key={m.meal} style={s.exerciseCard}>
                <Image source={{ uri: m.image }} style={s.mealImg} />
                <View style={{ padding: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: C.lime, fontWeight: '900', fontSize: 16 }}>{m.meal}</Text>
                    <Text style={s.durationTag}>{m.time}</Text>
                  </View>
                  <Text style={{ color: C.white, fontWeight: '700', fontSize: 15, marginTop: 6 }}>{m.main}</Text>
                  <Text style={{ color: C.cyan, fontSize: 13, marginTop: 4 }}>{m.option2}</Text>
                </View>
              </View>
            ))}

            <View style={s.card}>
              <Text style={s.h2}>Opciones para variar durante la semana</Text>
              <Text style={s.bullet}>• <Text style={{ fontWeight: '800', color: C.white }}>Proteínas:</Text> huevo, pollo, pescado, carne, queso, yogur, fríjoles y lentejas.</Text>
              <Text style={s.bullet}>• <Text style={{ fontWeight: '800', color: C.white }}>Frutas y verduras:</Text> naranja, mango, banano, papaya, tomate, zanahoria y espinaca.</Text>
              <Text style={s.bullet}>• <Text style={{ fontWeight: '800', color: C.white }}>Cereales y tubérculos:</Text> arroz, avena, arepa, pan, papa, yuca y plátano.</Text>
              <Text style={s.bullet}>• <Text style={{ fontWeight: '800', color: C.white }}>Grasas saludables:</Text> aguacate, frutos secos y semillas.</Text>
              <View style={[s.doseBox, { marginTop: 12 }]}>
                <Text style={{ color: C.cyan, fontWeight: '800', fontSize: 13 }}>💧 Hidratación:</Text>
                <Text style={{ color: C.white, fontSize: 12, marginTop: 3 }}>
                  Beber agua regularmente durante el día y tomar sorbos durante la actividad. No se requieren suplementos ni bebidas especiales.
                </Text>
              </View>
            </View>
          </View>
        )}

        {screen === 'seguimiento' && (
          <View style={s.card}>
            <Text style={s.badgeText}>REGISTRO REAL DE ACTIVIDAD</Text>
            <Text style={s.h1}>Ficha diaria de seguimiento</Text>
            <Text style={s.muted}>
              Registra lo que lograste hoy. Los ejercicios no realizados también son útiles para adaptar tus próximas sesiones.
            </Text>

            <Text style={[s.label, { marginTop: 14 }]}>1. Actividad prevista de hoy:</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {['Lunes — Sesión A', 'Martes — Recuperación', 'Miércoles — Sesión B', 'Jueves — Recuperación', 'Viernes — Sesión C', 'Sábado — Opcional'].map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setSelectedDay(d)}
                  style={[s.miniPill, selectedDay === d && { backgroundColor: C.lime, borderColor: C.lime }]}
                >
                  <Text style={{ color: selectedDay === d ? C.bg : C.white, fontSize: 12, fontWeight: '700' }}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[s.label, { marginTop: 16 }]}>2. Esfuerzo percibido durante la sesión:</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              {(['Suave', 'Moderado', 'Exigente'] as ('Suave' | 'Moderado' | 'Exigente')[]).map((ef) => (
                <TouchableOpacity
                  key={ef}
                  onPress={() => setEffortLabel(ef)}
                  style={[s.switchBtn, { flex: 1 }, effortLabel === ef && s.switchBtnActive]}
                >
                  <Text style={[s.switchText, effortLabel === ef && s.switchTextActive]}>{ef}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Field
              label="3. ¿Hubo molestias, dolor o complicaciones?"
              value={discomfortNotes}
              onChangeText={setDiscomfortNotes}
              placeholder="Ej. Ninguna, todo cómodo / Leve cansancio en piernas"
            />
            <Field
              label="4. Balance y observaciones del día:"
              value={generalNotes}
              onChangeText={setGeneralNotes}
              placeholder="¿Qué ejercicio fue más cómodo? ¿Cuál necesitó adaptación?"
              multiline
            />

            <View style={{ marginTop: 18 }}>
              <Action title="GUARDAR FICHA DEL DÍA" onPress={submitDailyTracking} />
            </View>
          </View>
        )}

        {screen === 'seguridad' && (
          <View style={s.card}>
            <Text style={[s.badgeText, { color: C.amber }]}>PROTOCOLO OBLIGATORIO</Text>
            <Text style={s.h1}>Recomendaciones de seguridad</Text>
            <Text style={{ color: C.amber, fontWeight: '800', fontSize: 15, marginBottom: 10 }}>
              La seguridad está primero
            </Text>
            {SAFETY_RULES.map((rule, i) => (
              <View key={i} style={s.safetyItem}>
                <Text style={{ color: C.white, fontSize: 14, lineHeight: 20 }}>⚠️ {rule}</Text>
              </View>
            ))}
            <View style={[s.doseBox, { marginTop: 14 }]}>
              <Text style={{ color: C.lime, fontWeight: '800', fontSize: 13 }}>Cierre de la semana:</Text>
              <Text style={{ color: C.white, fontSize: 13, marginTop: 4, lineHeight: 19 }}>
                El progreso se observa en la familiaridad con los movimientos, la técnica, la comodidad y la constancia; no en completar todo a cualquier costo.
              </Text>
            </View>
          </View>
        )}

        {screen === 'perfil' && profile && (
          <View style={s.card}>
            <Text style={s.badgeText}>DATOS PERSONALES Y BIOMETRÍA</Text>
            <Text style={s.h1}>Mi perfil físico</Text>
            <View style={s.statsGrid}>
              <View style={s.statBox}>
                <Text style={s.statVal}>{profile.age || '--'} años</Text>
                <Text style={s.statLbl}>Edad</Text>
              </View>
              <View style={s.statBox}>
                <Text style={s.statVal}>{profile.weight_kg || '--'} kg</Text>
                <Text style={s.statLbl}>Peso</Text>
              </View>
              <View style={s.statBox}>
                <Text style={s.statVal}>{profile.height_cm || '--'} cm</Text>
                <Text style={s.statLbl}>Talla</Text>
              </View>
            </View>
            <Text style={[s.bullet, { marginTop: 12 }]}>
              • <Text style={{ fontWeight: '800', color: C.white }}>IMC Estimado:</Text> {calcBMI(profile.weight_kg, profile.height_cm) || 'Sin calcular'}
            </Text>
            <Text style={s.bullet}>
              • <Text style={{ fontWeight: '800', color: C.white }}>Condición física/médica:</Text> {profile.medical_condition || 'Ninguna'}
            </Text>

            <Text style={[s.h2, { marginTop: 18 }]}>Actualizar mis medidas</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Field label="Edad" value={ageInput} onChangeText={setAgeInput} keyboardType="numeric" /></View>
              <View style={{ flex: 1 }}><Field label="Peso (kg)" value={weightInput} onChangeText={setWeightInput} keyboardType="numeric" /></View>
              <View style={{ flex: 1 }}><Field label="Talla (cm)" value={heightInput} onChangeText={setHeightInput} keyboardType="numeric" /></View>
            </View>
            <Field label="Condición física o médica" value={conditionInput} onChangeText={setConditionInput} />
            <View style={{ marginTop: 14 }}>
              <Action title="ACTUALIZAR DATOS" onPress={saveBiometrics} />
            </View>
          </View>
        )}

        {isAdmin && screen === 'usuarios' && (
          <View>
            <View style={s.card}>
              <Text style={s.badgeText}>GESTIÓN AUTOMATIZADA</Text>
              <Text style={s.h1}>Usuarios registrados ({users.length})</Text>
              <Text style={s.muted}>Aquí ves automáticamente a cada persona que se registra con su edad, peso, talla, nivel y condición médica.</Text>
            </View>
            {users.map((u) => (
              <View key={u.id} style={s.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: C.white, fontWeight: '900', fontSize: 16 }}>{u.full_name || 'Sin nombre'}</Text>
                  <Text style={s.durationTag}>{u.role.toUpperCase()} · {(u.fitness_level || 'leve').toUpperCase()}</Text>
                </View>
                <Text style={[s.muted, { marginTop: 6 }]}>
                  Edad: {u.age || '-'} años · Peso: {u.weight_kg || '-'} kg · Talla: {u.height_cm || '-'} cm
                </Text>
                <Text style={{ color: C.amber, fontSize: 12, marginTop: 4 }}>
                  Condición: {u.medical_condition || 'Ninguna reportada'}
                </Text>
              </View>
            ))}
          </View>
        )}

        {isAdmin && screen === 'respuestas' && (
          <View>
            <View style={s.card}>
              <Text style={s.badgeText}>SEGUIMIENTO EN TIEMPO REAL</Text>
              <Text style={s.h1}>Fichas diarias recibidas ({responses.length})</Text>
            </View>
            {responses.map((r) => (
              <View key={r.id} style={s.card}>
                <Text style={{ color: C.lime, fontWeight: '800', fontSize: 14 }}>{r.subject}</Text>
                <Text style={{ color: C.white, fontSize: 13, marginTop: 4 }}>{r.answer}</Text>
                <Text style={{ color: C.muted, fontSize: 11, marginTop: 6 }}>{new Date(r.created_at).toLocaleString()}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  loginWrap: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  loginWrapWide: { alignItems: 'center' },
  loginCard: { backgroundColor: C.panel, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  loginCardWide: { width: 520 },
  heroImg: { width: '100%', height: 190 },
  badgeRow: { alignSelf: 'flex-start', backgroundColor: '#1E354F', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, marginBottom: 8 },
  badgeText: { color: C.lime, fontSize: 11, fontWeight: '900', letterSpacing: 0.8 },
  brand: { color: C.white, fontSize: 32, fontWeight: '900', letterSpacing: 1 },
  brandSmall: { color: C.white, fontSize: 20, fontWeight: '900', letterSpacing: 0.8 },
  kicker: { color: C.muted, fontSize: 12, fontWeight: '700', marginTop: 2 },
  switchRow: { flexDirection: 'row', backgroundColor: C.bg, borderRadius: 12, padding: 4, marginTop: 16, marginBottom: 8 },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  switchBtnActive: { backgroundColor: C.lime },
  switchText: { color: C.muted, fontWeight: '800', fontSize: 13 },
  switchTextActive: { color: C.bg },
  label: { color: C.white, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  field: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: C.white, fontSize: 15 },
  action: { backgroundColor: C.lime, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  actionSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.lime },
  actionDisabled: { opacity: 0.5 },
  actionText: { color: C.bg, fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.panel, borderBottomWidth: 1, borderBottomColor: C.line },
  logoutBtn: { backgroundColor: C.panel2, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: C.line },
  navScroll: { maxHeight: 54, backgroundColor: C.panel, borderBottomWidth: 1, borderBottomColor: C.line },
  navPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, alignSelf: 'center' },
  navPillActive: { backgroundColor: C.lime, borderColor: C.lime },
  navText: { color: C.white, fontWeight: '700', fontSize: 13 },
  navTextActive: { color: C.bg, fontWeight: '900' },
  container: { padding: 16, maxWidth: 860, width: '100%', alignSelf: 'center', paddingBottom: 40 },
  safetyBanner: { backgroundColor: '#2B2110', borderWidth: 1, borderColor: C.amber, borderRadius: 14, padding: 12, marginBottom: 14 },
  card: { backgroundColor: C.panel, borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: C.line },
  h1: { color: C.white, fontSize: 22, fontWeight: '900', marginTop: 4, marginBottom: 6 },
  h2: { color: C.white, fontSize: 17, fontWeight: '800', marginBottom: 6 },
  muted: { color: C.muted, fontSize: 14, lineHeight: 20 },
  bullet: { color: C.muted, fontSize: 14, lineHeight: 22, marginTop: 4 },
  miniPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  dayCard: { backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  durationTag: { color: C.cyan, fontSize: 11, fontWeight: '800', backgroundColor: '#122B42', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  openSessionBtn: { backgroundColor: C.lime, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  sessionBanner: { width: '100%', height: 160, borderRadius: 12 },
  doseBox: { backgroundColor: C.bg, padding: 12, borderRadius: 12, marginTop: 12, borderWidth: 1, borderColor: C.line },
  exerciseCard: { backgroundColor: C.panel, borderRadius: 16, overflow: 'hidden', marginBottom: 14, borderWidth: 1, borderColor: C.line },
  exerciseImg: { width: '100%', height: 190 },
  mealImg: { width: '100%', height: 170 },
  dosePill: { backgroundColor: C.lime, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  techLabel: { color: C.lime, fontSize: 13, fontWeight: '800', marginTop: 8, marginBottom: 2 },
  checkBtn: { marginTop: 14, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.lime, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  
  safetyItem: { backgroundColor: C.bg, padding: 12, borderRadius: 10, marginTop: 8, borderLeftWidth: 3, borderLeftColor: C.amber },
  levelOption: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, marginTop: 8 },
  statsGrid: { flexDirection: 'row', gap: 10, marginTop: 10 },
  statBox: { flex: 1, backgroundColor: C.bg, padding: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: C.line },
  statVal: { color: C.lime, fontSize: 18, fontWeight: '900' },
  statLbl: { color: C.muted, fontSize: 12, marginTop: 2 },
  alertBox: { backgroundColor: '#3B1818', borderColor: C.danger, borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 10 },
  alertTitle: { color: C.danger, fontWeight: '800', fontSize: 13 },
  alertText: { color: C.white, fontSize: 12, marginTop: 2 }
});

