import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { databaseService } from '../../configDB';

interface LoginScreenProps {
    onLoginSuccess: (data: any) => void;
}

export const LoginScreen = ({ onLoginSuccess }: LoginScreenProps) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [hostUrl, setHostUrl] = useState('http://192.168.1.6:3001');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!username || !password) {
            Alert.alert('Error', 'Por favor ingresa usuario y contraseña');
            return;
        }

        setLoading(true);

        try {
            // URL del Middleware
            const MIDDLEWARE_URL = `${hostUrl}/login`;
            console.log(`Conectando a middleware: ${MIDDLEWARE_URL}`);

            const response = await fetch(MIDDLEWARE_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Error en autenticación');
            }

            console.log('Login exitoso, datos recibidos:', data);

            // Pasamos los datos al componente padre para manejar replicación y estado de instituciones
            onLoginSuccess(data);

        } catch (error: any) {
            console.error('Login error:', error);
            Alert.alert('Error de Login', error.message || 'No se pudo conectar al servidor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Couchbase POC</Text>
            <Text style={styles.subtitle}>Iniciar Sesión</Text>


            <Text style={styles.label}>Usuario</Text>
            <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="Ej: usuario1"
                autoCapitalize="none"
            />

            <Text style={styles.label}>Contraseña</Text>
            <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="******"
                secureTextEntry
            />

            <TouchableOpacity
                style={[styles.btn, loading && styles.btnDisabled]}
                onPress={handleLogin}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <Text style={styles.btnText}>Ingresar</Text>
                )}
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
        backgroundColor: '#f5f5f5'
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 10,
        color: 'black'
    },
    subtitle: {
        fontSize: 18,
        textAlign: 'center',
        marginBottom: 40,
        color: 'black'
    },
    form: {
        backgroundColor: 'white',
        padding: 20,
        borderRadius: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3
    },
    label: {
        marginBottom: 5,
        fontWeight: 'bold',
        color: 'black'
    },
    input: {
        borderWidth: 1,
        borderColor: 'black',
        padding: 12,
        borderRadius: 6,
        marginBottom: 20,
        backgroundColor: '#fafafa'
    },
    btn: {
        backgroundColor: 'black',
        padding: 15,
        borderRadius: 6,
        alignItems: 'center'
    },
    btnDisabled: {
        backgroundColor: '#666'
    },
    btnText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16
    }
});
