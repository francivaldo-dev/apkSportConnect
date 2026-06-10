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

export default function CadastroScreen() {
  const router = useRouter();
  
  // Estados do formulário
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  
  // Estados de controle da UI
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activeField, setActiveField] = useState<'nome' | 'email' | 'senha' | null>(null);

  const handleCadastro = async () => {
    if (!nomeCompleto.trim()) {
      Alert.alert('Campo Obrigatório', 'Por favor, insira seu nome completo.');
      return;
    }
    
    if (!email.trim() || !email.includes('@')) {
      Alert.alert('E-mail Inválido', 'Por favor, insira um endereço de e-mail válido.');
      return;
    }

    if (senha.length < 6) {
      Alert.alert('Senha Fraca', 'A senha deve conter no mínimo 6 caracteres.');
      return;
    }

    setLoading(true);

    try {
      // 1. Cria o usuário na autenticação do Supabase com metadados
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: {
          data: {
            nome: nomeCompleto.trim(),
          }
        }
      });

      if (error) {
        Alert.alert('Erro no Cadastro', error.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        // 2. Insere os dados adicionais na tabela pública 'perfis'
        // Observação: Se o email de confirmação estiver ativado no Supabase,
        // esta chamada pode falhar devido à falta de sessão ativa (RLS). 
        // Não há problema, pois inicializamos o perfil automaticamente no primeiro login.
        const { error: profileError } = await supabase
          .from('perfis')
          .insert([
            {
              id: data.user.id,
              nome: nomeCompleto.trim(),
              tipo_usuario: 'atleta'
            },
          ]);

        if (profileError) {
          console.log('Aviso de Perfil: Cadastro efetuado. O perfil será sincronizado no primeiro login.', profileError.message);
        }

        // 3. Exibe alerta informando sobre confirmação de e-mail se aplicável
        if (!data.session) {
          Alert.alert(
            'Confirmar E-mail',
            'Sua conta foi criada! Por favor, confirme o e-mail enviado antes de realizar o login.',
            [{ text: 'Entrar', onPress: () => router.replace('/login') }]
          );
        } else {
          router.replace('/(tabs)' as any);
        }
      } else {
        Alert.alert('Erro', 'Não foi possível concluir o registro. Tente novamente.');
      }
    } catch (err: any) {
      Alert.alert('Erro Inesperado', err.message || 'Ocorreu um erro ao processar o cadastro.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialSignUp = async (provider: 'google' | 'x') => {
    setLoading(true);
    const email = `demo-${provider}@sportconnect.com`;
    const password = 'password123';
    const nome = provider === 'google' ? 'Robert J.' : 'Alex T.';
    const tipo = provider === 'google' ? 'organizador' : 'atleta';
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { nome }
        }
      });
      
      if (error) {
        // Se a conta já existe, tenta fazer login diretamente
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (signInError) {
          Alert.alert('Erro', signInError.message);
          setLoading(false);
          return;
        }
        if (signInData?.session) {
          router.replace('/(tabs)' as any);
        }
        return;
      }

      if (data?.user) {
        await supabase.from('perfis').insert([
          {
            id: data.user.id,
            nome: nome,
            tipo_usuario: tipo,
          }
        ]);
        
        if (data.session) {
          router.replace('/(tabs)' as any);
        } else {
          Alert.alert('Conta Criada', 'Sua conta foi criada com sucesso!', [
            { text: 'Entrar', onPress: () => router.replace('/login') }
          ]);
        }
      }
    } catch (err: any) {
      Alert.alert('Erro Inesperado', err.message || 'Ocorreu um erro no cadastro social.');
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
          {/* Cabeçalho */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton} 
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            
            <View style={styles.logoContainer}>
              <Image 
                source={require('../assets/images/logo.png')} 
                style={{ width: 60, height: 60, marginBottom: 12, borderRadius: 30 }} 
              />
              <Text style={styles.title}>Criar Conta</Text>
              <Text style={styles.subtitle}>Cadastre-se para começar</Text>
            </View>
          </View>

          {/* Formulário */}
          <View style={styles.formCard}>
            
            {/* Input Nome Completo */}
            <View style={[
              styles.inputContainer,
              activeField === 'nome' && styles.inputActive
            ]}>
              <Ionicons name="person-outline" size={20} color={activeField === 'nome' ? '#0066FF' : '#71717A'} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Nome Completo"
                placeholderTextColor="#71717A"
                value={nomeCompleto}
                onChangeText={setNomeCompleto}
                onFocus={() => setActiveField('nome')}
                onBlur={() => setActiveField(null)}
                autoCapitalize="words"
              />
            </View>

            {/* Input E-mail */}
            <View style={[
              styles.inputContainer,
              activeField === 'email' && styles.inputActive
            ]}>
              <Ionicons name="mail-outline" size={20} color={activeField === 'email' ? '#0066FF' : '#71717A'} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="E-mail"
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
            <View style={[
              styles.inputContainer,
              activeField === 'senha' && styles.inputActive
            ]}>
              <Ionicons name="lock-closed-outline" size={20} color={activeField === 'senha' ? '#0066FF' : '#71717A'} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Senha"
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

            {/* Botão de Cadastro */}
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleCadastro}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>Criar Conta</Text>
              )}
            </TouchableOpacity>

            {/* Separador OU ENTRE COM */}
            <View style={styles.separatorContainer}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>OU ENTRE COM</Text>
              <View style={styles.separatorLine} />
            </View>

            {/* Botões de Redes Sociais Verticais */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => handleSocialSignUp('google')}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-google" size={18} color="#EA4335" style={{ marginRight: 8 }} />
              <Text style={styles.socialButtonText}>Continuar com Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.socialButton, { marginTop: 10 }]}
              onPress={() => handleSocialSignUp('x')}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-twitter" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.socialButtonText}>Continuar com X</Text>
            </TouchableOpacity>

          </View>

          {/* Footer Link para Login */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Já tem uma conta?</Text>
            <TouchableOpacity onPress={() => router.push('/login')} activeOpacity={0.7}>
              <Text style={styles.footerLink}>Entrar</Text>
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
  header: {
    marginBottom: 24,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 8,
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    zIndex: 10,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 64,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#A1A1AA',
    marginTop: 6,
  },
  formCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C0C0E',
    borderWidth: 1.5,
    borderColor: '#27272A',
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  inputActive: {
    borderColor: '#0066FF',
    backgroundColor: '#0C0C0E',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
  },
  eyeButton: {
    padding: 8,
  },
  submitButton: {
    backgroundColor: '#0066FF',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  submitButtonText: {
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
    fontSize: 11,
    fontWeight: '600',
    marginHorizontal: 12,
  },
  socialButton: {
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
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
