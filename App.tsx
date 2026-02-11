import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, TextInput, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator, Alert, Modal } from 'react-native';
import { databaseService } from './configDB';
import { repository, ItemAthlete } from './repository';
import { useAthletes } from './src/hooks/useAthletes';
import { useAthlete } from './src/hooks/useAthlete';
import { athleteListener } from './listenersChanges';
import { LoginScreen } from './src/screens/LoginScreen';
import { AuthService, SessionData } from './src/services/AuthService';

export interface Institution {
  id: string;
  name: string;
  channels?: string[];
}

const HomeScreen = ({
  onNavList,
  onNavCreate,
  currentInstitution,
  institutions,
  onSwitch,
  onLogout
}: {
  onNavList: () => void,
  onNavCreate: () => void,
  currentInstitution?: Institution | null,
  institutions: Institution[],
  onSwitch: (inst: Institution) => void,
  onLogout: () => void
}) => {
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <View style={styles.centerContainer}>
      <Text style={styles.title}>PruebaCouchbase</Text>

      {currentInstitution && (
        <View style={styles.institutionContainer}>
          <Text style={styles.instLabel}>Institución Actual:</Text>
          <Text style={styles.instName}>{currentInstitution.name}</Text>
          {institutions.length > 1 && (
            <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.changeBtn}>
              <Text style={styles.changeBtnText}>Cambiar</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <TouchableOpacity style={styles.btn} onPress={onNavList}>
        <Text style={styles.btnText}>Ver Atletas</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btn} onPress={onNavCreate}>
        <Text style={styles.btnText}>Crear Atleta</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.btn, styles.logoutBtn]} onPress={onLogout}>
        <Text style={[styles.btnText, styles.logoutText]}>Cerrar Sesión</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Seleccionar Institución</Text>
            <FlatList
              data={institutions}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    onSwitch(item);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[styles.modalItemText, item.id === currentInstitution?.id && styles.selectedItem]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const ListScreen = ({
  onBack,
  onEdit,
  onDelete,
  institutionId
}: {
  onBack: () => void,
  onEdit: (athlete: ItemAthlete) => void,
  onDelete: (id: string) => void,
  institutionId?: string
}) => {
  // Filtramos los atletas por la institución actual
  const athletes = useAthletes(institutionId);

  const confirmDelete = (athlete: ItemAthlete) => {
    Alert.alert(
      'Eliminar Atleta',
      `¿Estás seguro de eliminar a ${athlete.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => athlete.id && onDelete(athlete.id) }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>{'< Volver'}</Text>
      </TouchableOpacity>

      <Text style={styles.header}>Atletas</Text>

      {institutionId && <Text style={styles.subHeader}>Filtrado por Institución ID: {institutionId}</Text>}

      <FlatList
        data={athletes}
        keyExtractor={(item) => item.id || Math.random().toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => onEdit(item)}
          >
            <TouchableOpacity
              onPress={() => confirmDelete(item)}
              style={styles.deleteBtn}
            >
              <Text style={styles.deleteBtnText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.jsonText}>{JSON.stringify(item, null, 2)}</Text>
            <Text style={styles.hintText}>Toca para editar</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const FormScreen = ({
  initialData,
  onBack,
  onSave,
  defaultInstitutionId
}: {
  initialData?: ItemAthlete,
  onBack: () => void,
  onSave: (data: ItemAthlete) => void,
  defaultInstitutionId?: string
}) => {
  // Hook para escuchar cambios en tiempo real del atleta
  const liveAthlete = useAthlete(initialData?.id);

  // Estado local para cada campo
  const [name, setName] = useState(initialData?.name || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [docId, setDocId] = useState(initialData?.document_id || '');
  // Usamos el ID de la institución actual como default, asegurando que sea string
  const [instId, setInstId] = useState(initialData?.institution_id || (defaultInstitutionId ? String(defaultInstitutionId) : ''));

  // Sincronizar cambios remotos con el estado local del formulario
  useEffect(() => {
    if (liveAthlete) {
      console.log('🔄 Form actualizado desde DB:', liveAthlete.name);
      setName(liveAthlete.name || '');
      setEmail(liveAthlete.email || '');
      setDocId(liveAthlete.document_id || '');
      setInstId(liveAthlete.institution_id ? String(liveAthlete.institution_id) : '');
    }
  }, [liveAthlete]);

  const handleSave = () => {
    onSave({
      id: initialData?.id,
      type: 'atleta',
      name,
      email,
      document_id: docId,
      institution_id: instId,
      created_at: initialData?.created_at || null,
      updated_at: null,
      deleted_at: null
    });
  };

  const isEdit = !!initialData;

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>{'< Cancelar'}</Text>
      </TouchableOpacity>

      <Text style={styles.header}>{isEdit ? 'Editar Atleta' : 'Crear Atleta'}</Text>

      <Text style={styles.label}>Nombre:</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />

      <Text style={styles.label}>Email:</Text>
      <TextInput
        style={[styles.input, isEdit && styles.disabledInput]}
        value={email}
        onChangeText={setEmail}
        editable={!isEdit}
      />

      <Text style={styles.label}>Document ID:</Text>
      <TextInput style={styles.input} value={docId} onChangeText={setDocId} />

      <Text style={styles.label}>Institution ID:</Text>
      <TextInput style={styles.input} value={instId} onChangeText={setInstId} />

      <TouchableOpacity style={styles.btn} onPress={handleSave}>
        <Text style={styles.btnText}>{isEdit ? 'Actualizar' : 'Guardar'}</Text>
      </TouchableOpacity>

      {isEdit && (
        <TouchableOpacity
          style={[styles.btn, { marginTop: 10, borderColor: 'black', backgroundColor: 'black' }]}
          onPress={async () => {
            if (initialData?.id) {
              await repository.delete(initialData.id);
              onBack();
            }
          }}
        >
          <Text style={[styles.btnText, { color: 'white' }]}>Eliminar</Text>
        </TouchableOpacity>
      )}

    </ScrollView>
  );
};

export default function App() {
  const [screen, setScreen] = useState<'HOME' | 'LIST' | 'CREATE' | 'EDIT'>('HOME');
  const [selectedAthlete, setSelectedAthlete] = useState<ItemAthlete | undefined>(undefined);
  const [isDbReady, setIsDbReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Estados para instituciones
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [currentInst, setCurrentInst] = useState<Institution | null>(null);
  const [credentials, setCredentials] = useState<{ username: string, user_id: string, session_id: string } | null>(null);

  useEffect(() => {
    const init = async () => {
      await databaseService.initializeDatabase();
      setIsDbReady(true);

      // Check for existing session
      const session = await AuthService.getSession();
      if (session) {
        if (!session.couchbase?.session_id) {
          console.log('Session found but missing session_id (migration required). Clearing session.');
          await AuthService.clearSession();
          return;
        }

        const creds = {
          username: session.couchbase.username,
          user_id: session.couchbase.user_id || session.couchbase.username, // Fallback for migration
          session_id: session.couchbase.session_id
        };
        setCredentials(creds);
        setInstitutions(session.institutions);

        const lastInstId = await AuthService.getLastInstitution();
        let targetInst = session.institutions.find(i => i.id === lastInstId);

        if (!targetInst && session.institutions.length > 0) {
          targetInst = session.institutions[0];
        }

        if (targetInst) {
          setCurrentInst(targetInst);
          await startReplicationForInstitution(targetInst, creds);
        } else {
          // Edge case: Session exists but no institutions?
          // Users should re-login if data is corrupted or empty
          console.warn('⚠️ Session found but no valid institution context. Clearing session.');
          await AuthService.clearSession();
        }

        setIsLoggedIn(true);
        await athleteListener.start();
      }
    };
    init().catch(e => console.error(e));

    return () => {
      athleteListener.stop().catch(e => console.warn(e));
      databaseService.stopReplicator().catch(e => console.warn(e));
    };
  }, []);

  const handleCreate = async (data: ItemAthlete) => {
    try {
      await repository.createAthlete(data);
      setScreen('LIST');
    } catch (e) {
      Alert.alert('Error', 'No se pudo crear: ' + e);
    }
  };

  const handleUpdate = async (data: ItemAthlete) => {
    if (!data.id) return;
    try {
      await repository.updateAthlete(data.id, data);
      setScreen('LIST');
    } catch (e) {
      Alert.alert('Error', 'No se pudo actualizar: ' + e);
    }
  };

  const startReplicationForInstitution = async (inst: Institution, creds: { username: string, user_id: string, session_id: string }) => {
    try {
      // Lógica de Canales (Cliente Explicit):
      // El Middleware ya asignó permisos al usuario en el servidor (admin_channels).
      // Aquí decidimos QUÉ canales escuchar activamente en esta replicación.

      // 1. 'public': Datos globales
      // 2. inst.id: Datos de la institución actual
      // 3. creds.user_id: Datos privados del usuario
      const activeChannels = ['public', String(inst.id), creds.user_id];

      console.log(`✅ Configurando Sync para canales: ${JSON.stringify(activeChannels)}`);

      await databaseService.startReplication(creds.session_id, activeChannels, creds.username);
      console.log(`Replication restarted for institution: ${inst.name}`);
    } catch (e: any) {
      console.error("Error starting replication:", e);
      Alert.alert("Error de Sync", e.message);
    }
  };

  const handleLoginSuccess = async (data: any) => {
    // Extraemos session_id de la respuesta anidada response.couchbase.session.session_id
    // Asumimos que data es la respuesta completa
    const sessionId = data.couchbase?.session?.session_id;

    if (!sessionId) {
      Alert.alert('Error', 'No se recibió session_id del servidor');
      return;
    }

    // Extraemos user_id (puede venir en raiz o dentro de objeto user)
    // Prioridad: data.couchbase.user_id > data.user.id
    const userId = data.couchbase?.user_id ? String(data.couchbase.user_id) : (data.user?.id ? String(data.user.id) : data.couchbase?.username);

    console.log(`🔑 User ID detectado para canales: ${userId} (Username: ${data.couchbase.username})`);

    const creds = { username: data.couchbase.username, user_id: userId, session_id: sessionId };
    setCredentials(creds);

    let insts: Institution[] = [];

    // Check for explicit institutions object
    if (data.institutions && Array.isArray(data.institutions)) {
      // Ensure IDs are strings
      insts = data.institutions.map((inst: any) => ({
        ...inst,
        id: String(inst.id)
      }));
    }
    // Fallback: Check for user.institution_id array (as seen in recent logs)
    else if (data.user && Array.isArray(data.user.institution_id)) {
      console.log("⚠️ Using fallback parsing for institutions from user.institution_id");
      insts = data.user.institution_id.map((id: string | number) => ({
        id: String(id),
        name: `Institución ${id}`, // Placeholder as backend doesn't send names yet
        channels: [id] // Infer channel convention (just the ID)
      }));
    }

    // STRICT MODE: No default fallback.
    if (insts.length === 0) {
      Alert.alert("Error de Datos", "El usuario no tiene instituciones asignadas.");
      return;
    }

    setInstitutions(insts);

    // Save Session
    const sessionData: SessionData = {
      couchbase: {
        username: data.couchbase.username,
        user_id: userId,
        session_id: sessionId,
        channels: data.couchbase.channels || []
      },
      institutions: insts
    };
    await AuthService.saveSession(sessionData);

    // Auto-select first institution
    const first = insts[0];
    setCurrentInst(first);
    await AuthService.saveLastInstitution(first.id);
    await startReplicationForInstitution(first, creds);

    setIsLoggedIn(true);
    await athleteListener.start();
  };

  const handleSwitchInstitution = async (inst: Institution) => {
    if (!credentials) return;
    setCurrentInst(inst);
    await AuthService.saveLastInstitution(inst.id);
    await startReplicationForInstitution(inst, credentials);
  };

  const handleLogout = async () => {
    try {
      // 1. Stop Listeners
      await athleteListener.stop();

      // 2. Clear Session
      await AuthService.clearSession();

      // 3. Reset State
      setIsLoggedIn(false);
      setInstitutions([]);
      setCurrentInst(null);
      setCredentials(null);
      setScreen('HOME');

      // 4. Close DB (Optional: clear data if desired, for now just close)
      await databaseService.closeDatabase();

      // 5. Re-init DB for next user (fresh start)
      await databaseService.initializeDatabase();
      setIsDbReady(true);

    } catch (e) {
      console.error("Error logging out:", e);
      Alert.alert("Error", "Error al cerrar sesión");
    }
  };

  if (!isDbReady) return (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color="black" />
      <Text>Iniciando DB Local...</Text>
    </View>
  );

  if (!isLoggedIn) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
      {screen === 'HOME' && (
        <HomeScreen
          onNavList={() => setScreen('LIST')}
          onNavCreate={() => setScreen('CREATE')}
          currentInstitution={currentInst}
          institutions={institutions}
          onSwitch={handleSwitchInstitution}
          onLogout={handleLogout}
        />
      )}

      {screen === 'LIST' && (
        <ListScreen
          onBack={() => setScreen('HOME')}
          onEdit={(atleta) => {
            setSelectedAthlete(atleta);
            setScreen('EDIT');
          }}
          onDelete={async (id) => {
            try {
              await repository.delete(id);
            } catch (e) {
              Alert.alert('Error', 'No se pudo eliminar: ' + e);
            }
          }}
          institutionId={currentInst?.id}
        />
      )}

      {screen === 'CREATE' && (
        <FormScreen
          onBack={() => setScreen('HOME')}
          onSave={handleCreate}
          defaultInstitutionId={currentInst?.id}
        />
      )}

      {screen === 'EDIT' && selectedAthlete && (
        <FormScreen
          initialData={selectedAthlete}
          onBack={() => setScreen('LIST')}
          onSave={handleUpdate}
          defaultInstitutionId={currentInst?.id}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  title: { fontSize: 30, fontWeight: 'bold', marginBottom: 30, color: 'black' },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 10, color: 'black' },
  subHeader: { fontSize: 14, color: '#666', marginBottom: 20 },

  btn: {
    padding: 15,
    borderWidth: 2,
    borderColor: 'black',
    borderRadius: 8,
    marginBottom: 15,
    minWidth: 200,
    alignItems: 'center'
  },
  btnText: { fontSize: 18, fontWeight: 'bold', color: 'black' },

  backBtn: { marginBottom: 20, padding: 10 },
  backText: { fontSize: 16, fontWeight: 'bold' },

  card: {
    position: 'relative',
    borderWidth: 1,
    borderColor: 'black',
    padding: 10,
    paddingTop: 30,
    marginBottom: 10,
    borderRadius: 4
  },
  cardName: { fontSize: 16, fontWeight: 'bold', color: 'black' },
  cardEmail: { fontSize: 14, color: 'black' },
  deleteBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    padding: 5
  },
  deleteBtnText: { color: 'black', fontWeight: 'bold', fontSize: 18 },
  jsonText: { fontFamily: 'monospace', fontSize: 12, color: 'black' },
  hintText: { fontSize: 10, color: '#666', marginTop: 5, textAlign: 'right' },

  label: { fontSize: 16, fontWeight: 'bold', marginTop: 10, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: 'black',
    padding: 10,
    fontSize: 16,
    borderRadius: 4,
    marginBottom: 5
  },
  disabledInput: {
    backgroundColor: '#eee',
    color: '#999',
    borderColor: '#ccc'
  },

  // Institution Styles
  institutionContainer: {
    marginBottom: 30,
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    width: '80%'
  },
  instLabel: { fontSize: 14, color: '#666' },
  instName: { fontSize: 20, fontWeight: 'bold', color: '#333', marginVertical: 5 },
  changeBtn: { marginTop: 5, padding: 5 },
  changeBtnText: { color: 'black', fontWeight: 'bold' },

  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)'
  },
  modalContent: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    maxHeight: '60%'
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center'
  },
  modalItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  modalItemText: {
    fontSize: 16,
    textAlign: 'center'
  },
  selectedItem: {
    color: 'black',
    fontWeight: 'bold'
  },
  closeBtn: {
    marginTop: 15,
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#eee',
    borderRadius: 5
  },
  closeBtnText: {
    fontWeight: 'bold'
  },

  logoutBtn: {
    borderColor: 'black',
    marginTop: 20
  },
  logoutText: {
    color: 'black'
  }
});
