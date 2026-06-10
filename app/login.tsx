import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../supabase';

export default function LoginScreen() {
  const router = useRouter();

  // Estados do formulário
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  // Estados de controle da UI
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activeField, setActiveField] = useState<'email' | 'senha' | null>(null);

  const handleLogin = async () => {
    if (!email.trim()) {
      Alert.alert('Campo Obrigatório', 'Por favor, insira seu e-mail.');
      return;
    }

    if (!senha) {
      Alert.alert('Campo Obrigatório', 'Por favor, insira sua senha.');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      });

      if (error) {
        Alert.alert('Erro ao Entrar', error.message);
        setLoading(false);
        return;
      }

      if (data?.session) {
        router.replace('/(tabs)' as any);
      } else {
        Alert.alert('Login', 'Por favor, confirme sua conta no link enviado por e-mail.');
      }
    } catch (err: any) {
      Alert.alert('Erro Inesperado', err.message || 'Ocorreu um erro ao tentar realizar o login.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'x') => {
    setLoading(true);
    const email = `demo-${provider}@sportconnect.com`;
    const password = 'password123';
    const nome = provider === 'google' ? 'Robert J.' : 'Alex T.';
    const tipo = provider === 'google' ? 'organizador' : 'atleta'; // Google loga como organizador, X como atleta
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) {
        // Tenta cadastrar se não existir
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { nome }
          }
        });

        if (signUpError) {
          Alert.alert('Erro de Conexão', signUpError.message);
          setLoading(false);
          return;
        }

        if (signUpData?.user) {
          // Cria o perfil correspondente
          await supabase.from('perfis').insert([
            {
              id: signUpData.user.id,
              nome: nome,
              tipo_usuario: tipo,
            }
          ]);
          
          if (signUpData.session) {
            router.replace('/(tabs)' as any);
          } else {
            // Se precisar confirmar email, forçamos entrada direta para fins de teste no app
            Alert.alert('Confirmar Conta', 'Conta demo criada. Faça login com as credenciais demo ou use o modo visitante.');
          }
        }
      } else if (data?.session) {
        // Garante que o perfil existe no banco
        await supabase.from('perfis').upsert({
          id: data.session.user.id,
          nome: nome,
          tipo_usuario: tipo
        });
        router.replace('/(tabs)' as any);
      }
    } catch (err: any) {
      Alert.alert('Erro Inesperado', err.message || 'Ocorreu um erro ao processar o login social.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Logo / Cabeçalho */}
          <View style={styles.logoContainer}>
            <View style={styles.logoRow}>
              <Image 
                source={require('../assets/images/logo.png')} 
                style={{ width: 44, height: 44, marginRight: 12, borderRadius: 22 }} 
              />
              <Text style={styles.title}>SportConnect</Text>
            </View>
          </View>

          {/* Card de Login */}
          <View style={styles.card}>
            
            {/* Input E-mail */}
            <Text style={styles.label}>E-MAIL</Text>
            <View style={[
              styles.inputContainer,
              activeField === 'email' && styles.inputActive
            ]}>
              <TextInput
                style={styles.input}
                placeholder="seu@email.com"
                placeholderTextColor="#71717A"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setActiveField('email')}
                onBlur={() => setActiveField(null)}
              />
            </View>

            {/* Input Senha */}
            <Text style={styles.label}>SENHA</Text>
            <View style={[
              styles.inputContainer,
              activeField === 'senha' && styles.inputActive
            ]}>
              <TextInput
                style={styles.input}
                placeholder="Sua senha"
                placeholderTextColor="#71717A"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                value={senha}
                onChangeText={setSenha}
                onFocus={() => setActiveField('senha')}
                onBlur={() => setActiveField(null)}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color="#71717A"
                />
              </TouchableOpacity>
            </View>

            {/* Botão de Entrar (Login) */}
            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.loginButtonText}>Entrar</Text>
              )}
            </TouchableOpacity>

            {/* Separador OU */}
            <View style={styles.separatorContainer}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>OU</Text>
              <View style={styles.separatorLine} />
            </View>

            {/* Botões de Redes Sociais */}
            <View style={styles.socialButtonsRow}>
              <TouchableOpacity
                style={styles.socialButton}
                onPress={() => handleSocialLogin('google')}
                disabled={loading}
                activeOpacity={0.8}
              >
                <Ionicons name="logo-google" size={18} color="#EA4335" style={{ marginRight: 8 }} />
                <Text style={styles.socialButtonText}>Google</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.socialButton}
                onPress={() => handleSocialLogin('x')}
                disabled={loading}
                activeOpacity={0.8}
              >
                <Ionicons name="logo-twitter" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.socialButtonText}>X / Twitter</Text>
              </TouchableOpacity>
            </View>

            {/* Botão para Entrar como Visitante */}
            <TouchableOpacity
              style={styles.guestButton}
              onPress={async () => {
                setLoading(true);
                try {
                  await supabase.auth.signOut();
                } catch (err) {}
                setLoading(false);
                router.replace('/(tabs)' as any);
              }}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.guestButtonText}>Continuar como Visitante</Text>
            </TouchableOpacity>

          </View>

          {/* Footer de Navegação */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Não tem uma conta?</Text>
            <TouchableOpacity 
              onPress={() => router.push('/cadastro')}
              activeOpacity={0.7}
            >
              <Text style={styles.footerLink}>Cadastre-se</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0C0C0E',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 24,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#71717A',
    marginBottom: 8,
    marginTop: 16,
    letterSpacing: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C0C0E',
    borderWidth: 1.5,
    borderColor: '#27272A',
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 16,
  },
  inputActive: {
    borderColor: '#0066FF',
    backgroundColor: '#0C0C0E',
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
  },
  eyeButton: {
    padding: 8,
  },
  loginButton: {
    backgroundColor: '#0066FF',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  separatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#27272A',
  },
  separatorText: {
    color: '#71717A',
    fontSize: 12,
    fontWeight: '600',
    marginHorizontal: 12,
  },
  socialButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#0C0C0E',
    borderWidth: 1.5,
    borderColor: '#27272A',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  socialButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  guestButton: {
    borderWidth: 1.5,
    borderColor: '#27272A',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  guestButtonText: {
    color: '#71717A',
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 32,
    gap: 6,
  },
  footerText: {
    color: '#71717A',
    fontSize: 14,
  },
  footerLink: {
    color: '#0066FF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
