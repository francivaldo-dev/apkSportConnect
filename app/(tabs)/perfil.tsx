import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../supabase';

interface UserProfile {
  nome: string;
  tipo_usuario: 'atleta' | 'organizador' | 'admin';
}

export default function PerfilScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchUserData(false);
    });
    fetchUserData(true);
    return unsubscribe;
  }, [navigation]);

  const fetchUserData = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      
      const { data: { session } } = await supabase.auth.getSession();

      if (!session || !session.user) {
        setIsGuest(true);
        setProfile(null);
        setEmail(null);
        return;
      }

      const user = session.user;
      setIsGuest(false);
      setEmail(user.email ?? '');

      let userProfile: UserProfile;

      const { data, error } = await supabase
        .from('perfis')
        .select('nome, tipo_usuario')
        .eq('id', user.id)
        .single();

      if (error || !data) {
        const defaultProfile = {
          id: user.id,
          nome: user.user_metadata?.nome || 'Esportista',
          tipo_usuario: 'atleta' as const,
        };
        const { error: insertError } = await supabase
          .from('perfis')
          .insert([defaultProfile]);
        if (insertError) {
          console.log('Erro ao criar perfil automaticamente em perfil:', insertError.message);
        }
        userProfile = {
          nome: defaultProfile.nome,
          tipo_usuario: defaultProfile.tipo_usuario,
        };
      } else {
        userProfile = data as UserProfile;
      }
      setProfile(userProfile);
    } catch (err: any) {
      console.log('Erro ao carregar dados:', err.message);
      setIsGuest(true);
      setProfile(null);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      router.replace('/login');
    } catch (err: any) {
      Alert.alert('Erro', 'Ocorreu um erro ao sair.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066FF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Meu Perfil</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Card do Perfil */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatarCircle}>
              <Ionicons 
                name={isGuest ? "eye" : (profile?.tipo_usuario === 'admin' ? 'shield-checkmark' : (profile?.tipo_usuario === 'organizador' ? 'calendar' : 'football'))} 
                size={36} 
                color="#0066FF" 
              />
            </View>
          </View>

          <Text style={styles.userName}>
            {isGuest ? 'Modo Visitante' : profile?.nome}
          </Text>
          <Text style={styles.userEmail}>
            {isGuest ? 'Acesso público sem login' : email}
          </Text>

          <View style={styles.roleBadgeContainer}>
            <View style={[
              styles.roleBadge,
              { backgroundColor: isGuest ? '#27272A' : '#0066FF20' }
            ]}>
              <Text style={[
                styles.roleBadgeText,
                { color: isGuest ? '#A1A1AA' : '#0066FF' }
              ]}>
                {isGuest ? 'Visitante' : (profile?.tipo_usuario === 'admin' ? 'Administrador' : (profile?.tipo_usuario === 'organizador' ? 'Organizador' : 'Atleta'))}
              </Text>
            </View>
          </View>
        </View>

        {/* Lista de Opções / Configurações */}
        <View style={styles.optionsContainer}>
          <TouchableOpacity style={styles.optionItem} onPress={() => Alert.alert('Sucesso', 'Notificações ativadas!')}>
            <View style={styles.optionLeft}>
              <Ionicons name="notifications-outline" size={20} color="#A1A1AA" style={{ marginRight: 12 }} />
              <Text style={styles.optionText}>Notificações</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#71717A" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.optionItem} onPress={() => Alert.alert('Aviso', 'Esportes de interesse salvos!')}>
            <View style={styles.optionLeft}>
              <Ionicons name="heart-outline" size={20} color="#A1A1AA" style={{ marginRight: 12 }} />
              <Text style={styles.optionText}>Meus Esportes Favoritos</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#71717A" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.optionItem} onPress={() => Alert.alert('Sucesso', 'Configurações de privacidade salvas!')}>
            <View style={styles.optionLeft}>
              <Ionicons name="lock-closed-outline" size={20} color="#A1A1AA" style={{ marginRight: 12 }} />
              <Text style={styles.optionText}>Privacidade e Segurança</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#71717A" />
          </TouchableOpacity>
        </View>

        {/* Botão de Ação Inferior (Logout ou Login) */}
        {isGuest ? (
          <TouchableOpacity 
            style={styles.loginButton} 
            onPress={() => router.replace('/login')}
            activeOpacity={0.8}
          >
            <Ionicons name="log-in-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.loginButtonText}>Fazer Login / Criar Conta</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.logoutButton} 
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.logoutButtonText}>Sair da Conta</Text>
          </TouchableOpacity>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0C0C0E',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0C0C0E',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1C1C1E',
    backgroundColor: '#0C0C0E',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: 20,
    alignItems: 'center',
  },
  profileCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 24,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0066FF15',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#0066FF',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 13,
    color: '#A1A1AA',
    marginBottom: 16,
  },
  roleBadgeContainer: {
    flexDirection: 'row',
  },
  roleBadge: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 0.5,
    borderColor: '#0066FF',
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  optionsContainer: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#27272A',
    width: '100%',
    paddingHorizontal: 16,
    marginBottom: 32,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  loginButton: {
    flexDirection: 'row',
    backgroundColor: '#0066FF',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#EF4444',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
