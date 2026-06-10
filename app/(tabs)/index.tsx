import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../supabase';

interface UserProfile {
  nome: string;
  tipo_usuario: 'atleta' | 'organizador' | 'admin';
}

export default function HomeScreen() {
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
          console.log('Erro ao criar perfil automaticamente:', insertError.message);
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

  const handleAction = (actionName: string) => {
    Alert.alert('Sucesso', `${actionName} acionado com sucesso!`);
  };

  const canManage = profile?.tipo_usuario === 'organizador' || profile?.tipo_usuario === 'admin';

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066FF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Image 
            source={require('../../assets/images/logo.png')} 
            style={{ width: 28, height: 28, marginRight: 8, borderRadius: 14 }} 
          />
          <Text style={styles.appTitle}>SportConnect</Text>
        </View>
        <TouchableOpacity 
          style={styles.notificationButton}
          onPress={() => Alert.alert('Notificações', 'Você não tem notificações pendentes no momento.')}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Boas vindas */}
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeText}>Olá, {isGuest ? 'Atleta' : profile?.nome || 'Atleta'}</Text>
          <Text style={styles.welcomeSubtext}>Escolha uma ação para começar</Text>
        </View>

        {/* Card Grande: Ver Torneios */}
        <TouchableOpacity 
          style={styles.bigBlueCard} 
          onPress={() => router.push('/(tabs)/torneios' as any)}
          activeOpacity={0.9}
        >
          <View style={styles.bigBlueCardLeft}>
            <View style={styles.cupIconContainer}>
              <Ionicons name="trophy" size={28} color="#0066FF" />
            </View>
            <View style={{ marginTop: 12 }}>
              <Text style={styles.bigBlueCardTitle}>Ver Torneios</Text>
              <Text style={styles.bigBlueCardSubtitle}>Inscrições e rankings atuais</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#FFFFFF" style={styles.bigBlueCardChevron} />
        </TouchableOpacity>

        {/* Módulo de Permissões Condicionais (Administrador/Organizador) */}
        {canManage && (
          <View style={styles.managementSection}>
            <Text style={styles.sectionTitle}>Opções do Organizador</Text>
            <TouchableOpacity 
              style={styles.adminCard} 
              onPress={() => router.push('/criar-campeonato' as any)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle" size={24} color="#0066FF" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.adminCardTitle}>Novo Campeonato</Text>
                <Text style={styles.adminCardSubtitle}>Criar uma chave de campeonato</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#71717A" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.adminCard, { marginTop: 10 }]} 
              onPress={() => router.push('/(tabs)/torneios' as any)}
              activeOpacity={0.8}
            >
              <Ionicons name="construct" size={22} color="#10B981" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.adminCardTitle}>Painel de Operações</Text>
                <Text style={styles.adminCardSubtitle}>Gerenciar partidas da rodada</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#71717A" />
            </TouchableOpacity>
          </View>
        )}

        {/* Seção Próximas Partidas */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Próximas Partidas</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/aovivo' as any)}>
            <Text style={styles.seeAllText}>Ver tudo</Text>
          </TouchableOpacity>
        </View>

        {/* Lista Horizontal de Partidas */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
          <TouchableOpacity 
            style={styles.upcomingMatchCard}
            onPress={() => Alert.alert('Próxima Partida', 'Interclasse Vôlei • Hoje às 14:00 na Quadra A.')}
            activeOpacity={0.8}
          >
            <View style={styles.matchSportRow}>
              <Ionicons name="rose" size={14} color="#0066FF" style={{ marginRight: 6 }} />
              <Text style={styles.matchSportText}>Interclasse Vôlei</Text>
            </View>
            <Text style={styles.matchTimeText}>Hoje, 14:00</Text>
            <Text style={styles.matchLocationText}>Quadra A</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.upcomingMatchCard}
            onPress={() => Alert.alert('Próxima Partida', 'Futsal Masculino • Hoje às 15:30 na Arena Central.')}
            activeOpacity={0.8}
          >
            <View style={styles.matchSportRow}>
              <Ionicons name="football" size={14} color="#10B981" style={{ marginRight: 6 }} />
              <Text style={styles.matchSportText}>Futsal Inter</Text>
            </View>
            <Text style={styles.matchTimeText}>Hoje, 15:30</Text>
            <Text style={styles.matchLocationText}>Arena Central</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.upcomingMatchCard}
            onPress={() => Alert.alert('Próxima Partida', 'Basquete Regional • Amanhã às 10:00 na Quadra 1.')}
            activeOpacity={0.8}
          >
            <View style={styles.matchSportRow}>
              <Ionicons name="basketball" size={14} color="#F59E0B" style={{ marginRight: 6 }} />
              <Text style={styles.matchSportText}>Basquete Regional</Text>
            </View>
            <Text style={styles.matchTimeText}>Amanhã, 10:00</Text>
            <Text style={styles.matchLocationText}>Quadra 1</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Card: Partidas de Hoje */}
        <TouchableOpacity 
          style={styles.cardInfo}
          onPress={() => router.push('/(tabs)/aovivo' as any)}
          activeOpacity={0.8}
        >
          <View style={styles.cardInfoLeft}>
            <View style={styles.calendarIconContainer}>
              <Ionicons name="calendar-outline" size={22} color="#0066FF" />
            </View>
            <View style={{ marginLeft: 16 }}>
              <Text style={styles.cardInfoTitle}>Partidas de Hoje</Text>
              <Text style={styles.cardInfoSubtitle}>Sua agenda de competições</Text>
            </View>
          </View>
          <View style={styles.badgeCount}>
            <Text style={styles.badgeCountText}>3 HOJE</Text>
          </View>
        </TouchableOpacity>

        {/* Linha de Estatísticas */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>VITÓRIAS</Text>
            <Text style={styles.statValue}>12</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>JOGADAS</Text>
            <Text style={styles.statValue}>48</Text>
          </View>
        </View>

        {/* Card: Meu Perfil */}
        <TouchableOpacity 
          style={styles.cardInfo}
          onPress={() => router.push('/(tabs)/perfil' as any)}
          activeOpacity={0.8}
        >
          <View style={styles.cardInfoLeft}>
            <View style={styles.profileIconContainer}>
              <Ionicons name="person-outline" size={22} color="#A1A1AA" />
            </View>
            <View style={{ marginLeft: 16 }}>
              <Text style={styles.cardInfoTitle}>Meu Perfil</Text>
              <Text style={styles.cardInfoSubtitle}>Estatísticas e conquistas</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#71717A" />
        </TouchableOpacity>

        {/* Logout para Visitantes ou Logado */}
        <TouchableOpacity 
          style={styles.logoutRowButton}
          onPress={isGuest ? () => router.replace('/login') : handleLogout}
          activeOpacity={0.7}
        >
          <Ionicons 
            name={isGuest ? "log-in-outline" : "log-out-outline"} 
            size={18} 
            color={isGuest ? "#0066FF" : "#EF4444"} 
            style={{ marginRight: 8 }}
          />
          <Text style={[styles.logoutRowText, isGuest && { color: '#0066FF' }]}>
            {isGuest ? 'Fazer login na conta' : 'Sair da conta'}
          </Text>
        </TouchableOpacity>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1C1C1E',
    backgroundColor: '#0C0C0E',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0066FF',
  },
  notificationButton: {
    padding: 8,
    borderRadius: 50,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 80,
  },
  welcomeContainer: {
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  welcomeSubtext: {
    fontSize: 14,
    color: '#A1A1AA',
    marginTop: 4,
  },
  bigBlueCard: {
    backgroundColor: '#0066FF',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    height: 120,
  },
  bigBlueCardLeft: {
    flex: 1,
  },
  cupIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bigBlueCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  bigBlueCardSubtitle: {
    fontSize: 12,
    color: '#E0F2FE',
    marginTop: 2,
  },
  bigBlueCardChevron: {
    opacity: 0.8,
  },
  managementSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  adminCard: {
    flexDirection: 'row',
    backgroundColor: '#18181B',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  adminCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  adminCardSubtitle: {
    fontSize: 12,
    color: '#71717A',
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seeAllText: {
    color: '#0066FF',
    fontSize: 12,
    fontWeight: '600',
  },
  horizontalScroll: {
    gap: 12,
    paddingBottom: 20,
  },
  upcomingMatchCard: {
    width: 140,
    backgroundColor: '#18181B',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  matchSportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  matchSportText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  matchTimeText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  matchLocationText: {
    fontSize: 11,
    color: '#71717A',
    marginTop: 4,
  },
  cardInfo: {
    flexDirection: 'row',
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 16,
  },
  cardInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calendarIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0066FF15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#27272A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  cardInfoSubtitle: {
    fontSize: 12,
    color: '#71717A',
    marginTop: 2,
  },
  badgeCount: {
    backgroundColor: '#0066FF20',
    borderColor: '#0066FF',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeCountText: {
    color: '#0066FF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#71717A',
    letterSpacing: 1,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  logoutRowButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  logoutRowText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
});
