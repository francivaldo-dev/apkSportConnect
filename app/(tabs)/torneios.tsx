import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Interfaces
interface UserProfile {
  nome: string;
  tipo_usuario: 'atleta' | 'organizador' | 'admin';
}

interface Match {
  id: string;
  time_mandante: string;
  time_visitante: string;
  placar_mandante: number;
  placar_visitante: number;
  horario: string;
  modalidade: 'Basquete' | 'Vôlei' | 'Handebol' | 'Futsal' | 'Futebol';
  local: string;
  status: 'breve' | 'andamento' | 'concluido';
  periodo?: string;
  tempo?: string;
}

export default function TorneiosScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [setsDetail, setSetsDetail] = useState<any[] | null>(null);
  const [activeSetIndex, setActiveSetIndex] = useState(0);

  // Estados de Campeonatos (Atleta)
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [selectedTournament, setSelectedTournament] = useState<any | null>(null);
  const [selectedAthleteSport, setSelectedAthleteSport] = useState<string>('Todos');

  // Estados de Operação (Tela 2)
  const [activeSession, setActiveSession] = useState({
    status: 'ATIVA',
    tempoDecorrido: 9912, // 02:45:12 em segundos
    jogosConcluidos: 4,
    jogosTotais: 12,
    operador: 'Robert J.',
  });
  
  // Timer para tempo decorrido da sessão
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSession(prev => ({
        ...prev,
        tempoDecorrido: prev.tempoDecorrido + 1,
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatSeconds = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Partidas
  const [matches, setMatches] = useState<Match[]>([]);

  // Filtros de Próximas Partidas (Todos, Basquete, Vôlei, Handebol)
  const [selectedSport, setSelectedSport] = useState<'Todos' | 'Basquete' | 'Vôlei' | 'Handebol'>('Todos');

  // Modal Criar Partida
  const [showCreateMatchModal, setShowCreateMatchModal] = useState(false);
  const [newTimeMandante, setNewTimeMandante] = useState('');
  const [newTimeVisitante, setNewTimeVisitante] = useState('');
  const [newModalidade, setNewModalidade] = useState('Futsal');
  const [newGenero, setNewGenero] = useState<'Masculino' | 'Feminino' | 'Misto'>('Masculino');

  const GENEROS: Array<'Masculino' | 'Feminino' | 'Misto'> = ['Masculino', 'Feminino', 'Misto'];
  const MODALIDADES = ['Futsal', 'Futebol', 'Vôlei', 'Basquete', 'Handebol'];

  // Salva partidas no AsyncStorage
  const saveMatches = async (updated: Match[]) => {
    try {
      await AsyncStorage.setItem('saved_matches', JSON.stringify(updated));
    } catch (err) {
      console.log('Erro ao salvar partidas:', err);
    }
  };

  // Carrega partidas salvas do AsyncStorage ao iniciar
  useEffect(() => {
    const loadMatches = async () => {
      try {
        const saved = await AsyncStorage.getItem('saved_matches');
        if (saved) {
          setMatches(JSON.parse(saved));
        }
      } catch (err) {
        console.log('Erro ao carregar partidas:', err);
      }
    };
    loadMatches();
  }, []);

  const handleCriarPartida = () => {
    if (!newTimeMandante.trim() || !newTimeVisitante.trim()) {
      Alert.alert('Atenção', 'Preencha o nome dos dois times.');
      return;
    }
    const novaPartida: Match = {
      id: Date.now().toString(),
      time_mandante: newTimeMandante.trim(),
      time_visitante: newTimeVisitante.trim(),
      placar_mandante: 0,
      placar_visitante: 0,
      horario: 'A definir',
      modalidade: newModalidade as Match['modalidade'],
      local: 'A definir',
      status: 'breve',
    };
    setMatches(prev => {
      const updated = [novaPartida, ...prev];
      saveMatches(updated);
      return updated;
    });
    setNewTimeMandante('');
    setNewTimeVisitante('');
    setNewModalidade('Futsal');
    setNewGenero('Masculino');
    setShowCreateMatchModal(false);
    Alert.alert('✅ Sucesso', `Partida criada: ${novaPartida.time_mandante} vs ${novaPartida.time_visitante} (${newModalidade} ${newGenero})`);
  };

  const fetchUserData = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      
      // Usa getSession() para evitar cache do getUser()
      const { data: { session } } = await supabase.auth.getSession();

      if (!session || !session.user) {
        setIsGuest(true);
        setProfile(null);
        return;
      }

      const user = session.user;
      setIsGuest(false);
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
          console.log('Erro ao criar perfil automaticamente em torneios:', insertError.message);
        }
        userProfile = {
          nome: defaultProfile.nome,
          tipo_usuario: defaultProfile.tipo_usuario,
        };
      } else {
        userProfile = data as UserProfile;
      }
      setProfile(userProfile);
      if (userProfile.nome) {
        setActiveSession(prev => ({ ...prev, operador: userProfile.nome }));
      }
    } catch (err: any) {
      console.log('Erro ao carregar dados:', err.message);
      setIsGuest(true);
      setProfile(null);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const loadTournaments = async () => {
    try {
      const saved = await AsyncStorage.getItem('custom_tournaments');
      const custom = saved ? JSON.parse(saved) : [];
      
      const defaultTourneys = [
        {
          id: 'copa2024',
          nome: 'Copa Universitária 2024',
          modalidade: 'Futsal Masculino',
          sportType: 'Futsal',
          dataInicio: '24 Out, 2024',
          local: 'Arena Central, Quadra 4',
          fase: 'PRONTO PARA INICIAR',
          competidores: 16,
          premiacao: 'R$ 5.000',
          partidas: 48,
          progresso: 0.0,
        },
        {
          id: 'champions2024',
          nome: 'Champions League 2024',
          modalidade: 'Fase de Grupos • Rodada 5/6',
          sportType: 'Futebol',
          dataInicio: '15 Mai, 2024',
          local: 'Estádio Olímpico',
          fase: 'EM ANDAMENTO',
          competidores: 32,
          premiacao: 'R$ 50.000',
          partidas: 96,
          progresso: 0.8,
        },
        {
          id: 'nba2024',
          nome: 'NBA Summer League',
          modalidade: 'Playoffs • Semifinais',
          sportType: 'Basquete',
          dataInicio: '10 Jul, 2024',
          local: 'Arena Las Vegas',
          fase: 'EM ANDAMENTO',
          competidores: 8,
          premiacao: 'R$ 20.000',
          partidas: 15,
          progresso: 0.75,
        },
        {
          id: 'garros2024',
          nome: 'Roland Garros Open',
          modalidade: 'Quartas de Final • Dia 1',
          sportType: 'Vôlei',
          dataInicio: '28 Mai, 2024',
          local: 'Quadra de Argila',
          fase: 'EM ANDAMENTO',
          competidores: 16,
          premiacao: 'R$ 15.000',
          partidas: 30,
          progresso: 0.6,
        },
        {
          id: 'volleyball2024',
          nome: 'Regional Volleyball Pro',
          modalidade: 'Fase de Inscrição',
          sportType: 'Vôlei',
          dataInicio: '12 Out, 2024',
          local: 'Ginásio Municipal',
          fase: 'FASE DE INSCRIÇÃO',
          competidores: 12,
          premiacao: 'R$ 3.000',
          partidas: 22,
          progresso: 0.1,
        }
      ];

      setTournaments([...defaultTourneys, ...custom]);
    } catch (err) {
      console.log('Erro ao carregar campeonatos:', err);
    }
  };

  useEffect(() => {
    fetchUserData();
    loadTournaments();
  }, []);

  // Monitora alterações de placar no AsyncStorage sempre que a tela ganha foco
  useEffect(() => {
    const loadSavedScores = async () => {
      try {
        const savedMatch = await AsyncStorage.getItem('active_match_scores');
        if (savedMatch) {
          const { placar_mandante, placar_visitante, sets, status, activeSetIndex, id } = JSON.parse(savedMatch);
          setMatches(prev => prev.map(m => m.id === (id || '1') ? {
            ...m,
            placar_mandante: placar_mandante,
            placar_visitante: placar_visitante,
            status: (status || m.status) as Match['status'],
            horario: status === 'concluido' ? 'Concluído' : `Andamento • ${placar_mandante}-${placar_visitante}`,
          } : m));
          if (sets) {
            setSetsDetail(sets);
          }
          if (activeSetIndex !== undefined) {
            setActiveSetIndex(activeSetIndex);
          }
        }
      } catch (err) {
        console.log('Erro ao ler placares salvos:', err);
      }
    };

    const unsubscribe = navigation.addListener('focus', () => {
      fetchUserData(false);
      loadSavedScores();
      loadTournaments();
    });
    
    loadSavedScores();
    return unsubscribe;
  }, [navigation]);


  const handleManageScore = async (match: Match) => {
    await AsyncStorage.setItem('current_edit_match', JSON.stringify(match));
    router.push('/partida-placar');
  };

  const prepareMatch = (matchId: string) => {
    setMatches(prev => {
      const updated = prev.map(m => {
        if (m.id === matchId) {
          return { ...m, status: 'andamento' as const, horario: '1º Período • 00:00' };
        }
        if (m.status === 'andamento') {
          return { ...m, status: 'breve' as const };
        }
        return m;
      });
      saveMatches(updated);
      return updated;
    });
    AsyncStorage.removeItem('active_match_scores');
    Alert.alert('Sucesso', 'Partida foi movida para o andamento!');
  };

  // Checa se o usuário é organizador ou admin
  const canManage = profile?.tipo_usuario === 'organizador' || profile?.tipo_usuario === 'admin';

  // Altera o título da Tab dinamicamente
  useEffect(() => {
    if (!loading) {
      navigation.setOptions({
        title: canManage ? 'Operações' : 'Torneios',
      });
    }
  }, [canManage, loading]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066FF" />
      </View>
    );
  }

  // --- RENDER 1: VISUALIZAÇÃO DE OPERAÇÕES (TELA 2) ---
  if (canManage) {
    const upcomingFiltered = matches.filter(m => {
      if (m.status !== 'breve') return false;
      if (selectedSport === 'Todos') return true;
      return m.modalidade === selectedSport;
    });

    const matchInProgress = matches.find(m => m.status === 'andamento');

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <Image 
              source={require('../../assets/images/logo.png')} 
              style={{ width: 28, height: 28, marginRight: 8, borderRadius: 14 }} 
            />
            <Text style={styles.logoText}>SportConnect</Text>
          </View>
          <View style={styles.operatorAvatar}>
            <Ionicons name="person-circle" size={32} color="#A1A1AA" />
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* Card: Sessão em Operação */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Sessão em Operação</Text>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>ATIVA</Text>
              </View>
            </View>

            <View style={styles.sessionGrid}>
              <View style={styles.sessionItem}>
                <Text style={styles.sessionLabel}>TEMPO CORRIDO</Text>
                <Text style={styles.sessionValueTime}>{formatSeconds(activeSession.tempoDecorrido)}</Text>
              </View>
              <View style={styles.sessionItem}>
                <Text style={styles.sessionLabel}>JOGOS CONCLUÍDOS</Text>
                <Text style={styles.sessionValue}>{activeSession.jogosConcluidos} / {activeSession.jogosTotais}</Text>
              </View>
            </View>
            
            <View style={styles.operatorDivider} />
            <View style={styles.operatorRow}>
              <Text style={styles.operatorLabel}>OPERADOR</Text>
              <Text style={styles.operatorName}>{activeSession.operador}</Text>
            </View>
          </View>

          {/* Card: Partida em Andamento */}
          <Text style={styles.sectionHeader}>Partida em Andamento</Text>
          {matchInProgress ? (
            <View style={styles.card}>
              <View style={styles.matchProgressHeader}>
                <View style={styles.liveClockBadge}>
                  <View style={styles.redDot} />
                  <Text style={styles.liveClockText}>3ºQ • 08:42</Text>
                </View>
                <View style={styles.locationRow}>
                  <Ionicons name="location-outline" size={14} color="#A1A1AA" style={{ marginRight: 4 }} />
                  <Text style={styles.locationText}>{matchInProgress.local}</Text>
                </View>
              </View>

              <View style={styles.teamsRow}>
                <View style={styles.teamContainer}>
                  <View style={styles.teamLogoBg}>
                    <Ionicons name="shield-half" size={36} color="#0066FF" />
                  </View>
                  <Text style={styles.teamName}>{matchInProgress.time_mandante}</Text>
                  <Text style={styles.teamScore}>{matchInProgress.placar_mandante}</Text>
                </View>

                <Text style={styles.vsText}>VS</Text>

                <View style={styles.teamContainer}>
                  <View style={styles.teamLogoBg}>
                    <Ionicons name="shield" size={36} color="#4ADE80" />
                  </View>
                  <Text style={styles.teamName}>{matchInProgress.time_visitante}</Text>
                  <Text style={styles.teamScore}>{matchInProgress.placar_visitante}</Text>
                </View>
              </View>

              {/* Sets Detail */}
              {setsDetail && (
                <View style={styles.setsDetailContainer}>
                  <Text style={styles.setsDetailText}>
                    Sets: {setsDetail.map((s: any, idx: number) => s.concluido ? `${s.mandante}-${s.visitante}` : (idx === activeSetIndex ? `(${s.mandante}-${s.visitante})` : '')).filter(Boolean).join(', ')}
                  </Text>
                </View>
              )}

              <TouchableOpacity 
                style={styles.manageScoreButton}
                onPress={() => handleManageScore(matchInProgress)}
                activeOpacity={0.8}
              >
                <Ionicons name="create-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.manageScoreButtonText}>Gerenciar Placar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyCardText}>Nenhuma partida activa no momento.</Text>
            </View>
          )}

          {/* Section: Próximas Partidas */}
          <Text style={styles.sectionHeader}>Próximas Partidas</Text>
          
          {/* Filtros de Esporte */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterPillsContainer}>
            {(['Todos', 'Basquete', 'Vôlei', 'Handebol'] as const).map(sport => (
              <TouchableOpacity
                key={sport}
                style={[
                  styles.filterPill,
                  selectedSport === sport && styles.filterPillActive
                ]}
                onPress={() => setSelectedSport(sport)}
              >
                <Text style={[
                  styles.filterPillText,
                  selectedSport === sport && styles.filterPillTextActive
                ]}>{sport}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Lista de Partidas Futuras */}
          {upcomingFiltered.length > 0 ? (
            upcomingFiltered.map(item => (
              <View key={item.id} style={styles.upcomingCard}>
                <View style={styles.upcomingHeader}>
                  <Text style={styles.upcomingInfo}>{item.horario} - {item.modalidade}</Text>
                  <View style={styles.upcomingVenueBadge}>
                    <Text style={styles.upcomingVenueText}>{item.local}</Text>
                  </View>
                </View>
                
                <View style={styles.upcomingTeamsRow}>
                  <View style={styles.upcomingTeam}>
                    <View style={styles.upcomingShieldPlaceholder}>
                      <Ionicons name="shield-outline" size={20} color="#A1A1AA" />
                    </View>
                    <Text style={styles.upcomingTeamName}>{item.time_mandante}</Text>
                  </View>
                  
                  <Text style={styles.upcomingVs}>VS</Text>
                  
                  <View style={styles.upcomingTeam}>
                    <View style={styles.upcomingShieldPlaceholder}>
                      <Ionicons name="shield-outline" size={20} color="#A1A1AA" />
                    </View>
                    <Text style={styles.upcomingTeamName}>{item.time_visitante}</Text>
                  </View>
                </View>

                <TouchableOpacity 
                  style={styles.prepareMatchButton}
                  onPress={() => prepareMatch(item.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.prepareMatchButtonText}>PREPARAR PARTIDA</Text>
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyCardText}>Nenhuma próxima partida nesta modalidade.</Text>
            </View>
          )}

        </ScrollView>

        {/* FAB: Adicionar Partida */}
        <TouchableOpacity 
          style={styles.fabButton}
          onPress={() => setShowCreateMatchModal(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Modal: Criar Partida */}
        <Modal
          visible={showCreateMatchModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowCreateMatchModal(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContainer}>
                {/* Header do Modal */}
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Nova Partida</Text>
                  <TouchableOpacity onPress={() => setShowCreateMatchModal(false)}>
                    <Ionicons name="close" size={24} color="#A1A1AA" />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Campo Time Mandante */}
                  <Text style={styles.modalLabel}>Time Mandante (Casa)</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Ex: Falcons FC"
                    placeholderTextColor="#52525B"
                    value={newTimeMandante}
                    onChangeText={setNewTimeMandante}
                    autoCapitalize="words"
                  />

                  {/* VS Separator */}
                  <View style={styles.modalVsRow}>
                    <View style={styles.modalVsDivider} />
                    <Text style={styles.modalVsText}>VS</Text>
                    <View style={styles.modalVsDivider} />
                  </View>

                  {/* Campo Time Visitante */}
                  <Text style={styles.modalLabel}>Time Visitante (Fora)</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Ex: Rangers United"
                    placeholderTextColor="#52525B"
                    value={newTimeVisitante}
                    onChangeText={setNewTimeVisitante}
                    autoCapitalize="words"
                  />

                  {/* Seletor de Modalidade */}
                  <Text style={[styles.modalLabel, { marginTop: 20 }]}>Modalidade</Text>
                  <View style={styles.modalModalidadeGrid}>
                    {MODALIDADES.map(m => (
                      <TouchableOpacity
                        key={m}
                        style={[
                          styles.modalModalidadePill,
                          newModalidade === m && styles.modalModalidadePillActive,
                        ]}
                        onPress={() => setNewModalidade(m)}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={
                            m === 'Vôlei' ? 'rose' :
                            m === 'Basquete' ? 'basketball' :
                            m === 'Handebol' ? 'hand-left' :
                            'football'
                          }
                          size={16}
                          color={newModalidade === m ? '#FFFFFF' : '#71717A'}
                          style={{ marginRight: 6 }}
                        />
                        <Text style={[
                          styles.modalModalidadePillText,
                          newModalidade === m && styles.modalModalidadePillTextActive,
                        ]}>{m}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Seletor de Gênero */}
                  <Text style={[styles.modalLabel, { marginTop: 20 }]}>Gênero</Text>
                  <View style={styles.modalGeneroRow}>
                    {GENEROS.map(g => (
                      <TouchableOpacity
                        key={g}
                        style={[
                          styles.modalGeneroPill,
                          newGenero === g && styles.modalGeneroPillActive,
                        ]}
                        onPress={() => setNewGenero(g)}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={
                            g === 'Masculino' ? 'male' :
                            g === 'Feminino' ? 'female' : 'male-female'
                          }
                          size={15}
                          color={newGenero === g ? '#FFFFFF' : '#71717A'}
                          style={{ marginRight: 5 }}
                        />
                        <Text style={[
                          styles.modalModalidadePillText,
                          newGenero === g && styles.modalModalidadePillTextActive,
                        ]}>{g}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Botão Confirmar */}
                  <TouchableOpacity
                    style={styles.modalConfirmButton}
                    onPress={handleCriarPartida}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text style={styles.modalConfirmButtonText}>Criar Partida</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modalCancelButton}
                    onPress={() => setShowCreateMatchModal(false)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.modalCancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

      </SafeAreaView>
    );
  }

  // --- RENDER 2: ATLETA (CAMPEONATOS ATIVOS / TOURNAMENT HUB) ---
  if (selectedTournament) {
    // RENDER: Tournament Hub (Tela 3)
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <TouchableOpacity onPress={() => setSelectedTournament(null)} style={styles.backButtonIcon}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.logoText}>Tournament Hub</Text>
          </View>
          <TouchableOpacity 
            style={styles.operatorAvatar}
            onPress={() => Alert.alert('Pesquisa', 'Pesquisa de times no campeonato.')}
          >
            <Ionicons name="search" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Banner Card principal do Torneio */}
          <View style={styles.bannerCard}>
            <View style={styles.bannerBackgroundOverlay} />
            
            <View style={styles.bannerBadgesRow}>
              <View style={styles.bannerLiveBadge}>
                <View style={styles.blueDot} />
                <Text style={styles.bannerLiveBadgeText}>{selectedTournament.fase}</Text>
              </View>
              <View style={styles.bannerSportBadge}>
                <Text style={styles.bannerSportBadgeText}>{selectedTournament.modalidade.toUpperCase()}</Text>
              </View>
            </View>

            <Text style={styles.bannerTitle}>{selectedTournament.nome}</Text>
            <Text style={styles.bannerSubtitle}>{selectedTournament.dataInicio} • {selectedTournament.local}</Text>

            {selectedTournament.fase === 'PRONTO PARA INICIAR' && canManage && (
              <TouchableOpacity 
                style={styles.bannerStartButton}
                onPress={() => {
                  setSelectedTournament((prev: any) => ({ ...prev, fase: 'EM ANDAMENTO' }));
                  setTournaments((prev: any[]) => prev.map(t => t.id === selectedTournament.id ? { ...t, fase: 'EM ANDAMENTO', progresso: 0.2 } : t));
                  Alert.alert('Sucesso', 'Campeonato Iniciado com Sucesso!');
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="play" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.bannerStartButtonText}>Iniciar Campeonato</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Resumo do Torneio */}
          <Text style={styles.sectionHeader}>RESUMO DO TORNEIO</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <View style={styles.summaryIconContainer}>
                  <Ionicons name="trophy-outline" size={16} color="#A1A1AA" />
                </View>
                <Text style={styles.summaryLabel}>Partidas</Text>
              </View>
              <Text style={styles.summaryValue}>{selectedTournament.partidas || 48}</Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <View style={styles.summaryIconContainer}>
                  <Ionicons name="cash-outline" size={16} color="#A1A1AA" />
                </View>
                <Text style={styles.summaryLabel}>Premiação</Text>
              </View>
              <Text style={[styles.summaryValue, { color: '#0066FF', fontWeight: 'bold' }]}>{selectedTournament.premiacao || 'R$ 5.000'}</Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <View style={styles.summaryIconContainer}>
                  <Ionicons name="grid-outline" size={16} color="#A1A1AA" />
                </View>
                <Text style={styles.summaryLabel}>Formato</Text>
              </View>
              <Text style={styles.summaryValue}>Eliminatórias</Text>
            </View>
          </View>

          {/* Card: 16/16 Times */}
          <View style={styles.teamsStatusCard}>
            <View style={styles.teamsStatusLeft}>
              <View style={styles.peopleIconContainer}>
                <Ionicons name="people" size={20} color="#0066FF" />
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.teamsStatusTitle}>{selectedTournament.competidores}/{selectedTournament.competidores} Times</Text>
                <Text style={styles.teamsStatusSubtitle}>Inscrições Encerradas</Text>
              </View>
            </View>
          </View>

          {/* Card: Cronograma de Partidas */}
          <View style={styles.card}>
            <View style={styles.scheduleHeader}>
              <View>
                <Text style={styles.scheduleTitle}>Cronograma de Partidas</Text>
              </View>
              <View style={styles.phaseBadge}>
                <Text style={styles.phaseBadgeText}>OITAVAS DE FINAL</Text>
              </View>
            </View>
            
            <TouchableOpacity 
              style={styles.viewChampionshipLink}
              onPress={() => Alert.alert('Chaveamento', 'Chaveamento completo do torneio carregado com sucesso!')}
            >
              <Text style={styles.viewChampionshipText}>Ver Chaveamento Completo</Text>
              <Ionicons name="open-outline" size={14} color="#0066FF" style={{ marginLeft: 4 }} />
            </TouchableOpacity>

            {/* Subcard da Partida */}
            <View style={styles.scheduleMatchCard}>
              <View style={styles.scheduleMatchMeta}>
                <Text style={styles.scheduleMatchNumber}>JOGO 01 • 14:00</Text>
                <View style={styles.soonBadge}>
                  <Text style={styles.soonBadgeText}>Em Breve</Text>
                </View>
              </View>
              
              <View style={styles.scheduleTeamRow}>
                <View style={styles.scheduleTeamLeft}>
                  <View style={styles.blueDot} />
                  <Text style={styles.scheduleTeamName}>Titãs Acadêmicos</Text>
                </View>
                <Text style={styles.scheduleScore}>-</Text>
              </View>

              <View style={styles.scheduleTeamRow}>
                <View style={styles.scheduleTeamLeft}>
                  <View style={styles.redDot} />
                  <Text style={styles.scheduleTeamName}>Dragões Eng.</Text>
                </View>
                <Text style={styles.scheduleScore}>-</Text>
              </View>
            </View>
          </View>

          {/* Times Confirmados */}
          <View style={styles.confirmedHeaderRow}>
            <Text style={styles.sectionHeader}>Times Confirmados</Text>
            <View style={styles.confirmedCountBadge}>
              <Text style={styles.confirmedCountText}>{selectedTournament.competidores} Participantes</Text>
            </View>
          </View>

          {/* Lista de times confirmados */}
          <View style={styles.confirmedContainer}>
            {[
              { id: '1', name: 'Titãs Acadêmicos', detail: 'Semente #1 • Ciência da Computação', icon: 'shield', color: '#0066FF' },
              { id: '2', name: 'Dragões da Engenharia', detail: 'Semente #4 • Escola de Engenharia', icon: 'rocket', color: '#EF4444' },
              { id: '3', name: 'Atlética Direito', detail: 'Semente #8 • Faculdade de Direito', icon: 'football', color: '#10B981' },
            ].map(t => (
              <TouchableOpacity 
                key={t.id} 
                style={styles.confirmedTeamItem}
                onPress={() => Alert.alert(`Roster - ${t.name}`, `${t.detail}\n\nJogadores inscritos: 12\nCapitão: Lucas M.`)}
              >
                <View style={styles.confirmedTeamLeft}>
                  <View style={[styles.teamIconBadge, { backgroundColor: `${t.color}20` }]}>
                    <Ionicons name={t.icon as any} size={20} color={t.color} />
                  </View>
                  <View style={{ marginLeft: 12 }}>
                    <Text style={styles.confirmedTeamName}>{t.name}</Text>
                    <Text style={styles.confirmedTeamDetail}>{t.detail}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#A1A1AA" />
              </TouchableOpacity>
            ))}
            
            <TouchableOpacity 
              style={styles.viewAllTeamsButton}
              onPress={() => Alert.alert('Participantes', `Total de ${selectedTournament.competidores} equipes confirmadas no campeonato.`)}
            >
              <Text style={styles.viewAllTeamsButtonText}>Ver Todos os Participantes</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // RENDER: Campeonatos Ativos (Tela 4 de Atleta)
  const athleteFiltered = tournaments.filter(t => {
    if (selectedAthleteSport === 'Todos') return true;
    return t.sportType === selectedAthleteSport;
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Image 
            source={require('../../assets/images/logo.png')} 
            style={{ width: 28, height: 28, marginRight: 8, borderRadius: 14 }} 
          />
          <Text style={styles.logoText}>SportConnect</Text>
        </View>
        <TouchableOpacity 
          style={styles.operatorAvatar}
          onPress={() => Alert.alert('Buscar', 'Buscar por campeonatos ou chaves.')}
        >
          <Ionicons name="search" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.titleText}>Campeonatos Ativos</Text>

        {/* Chips de Filtro */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterPillsContainer}>
          {['Todos', 'Futebol', 'Vôlei', 'Basquete', 'Futsal'].map(sport => (
            <TouchableOpacity
              key={sport}
              style={[
                styles.filterPill,
                selectedAthleteSport === sport && styles.filterPillActive
              ]}
              onPress={() => setSelectedAthleteSport(sport)}
              activeOpacity={0.8}
            >
              <Text style={[
                styles.filterPillText,
                selectedAthleteSport === sport && styles.filterPillTextActive
              ]}>{sport}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Lista de Campeonatos */}
        {athleteFiltered.map(t => (
          <TouchableOpacity
            key={t.id}
            style={styles.activeTourneyCard}
            onPress={() => setSelectedTournament(t)}
            activeOpacity={0.8}
          >
            <View style={styles.tourneyCardHeader}>
              <View style={styles.tourneyBadgeContainer}>
                <Ionicons 
                  name={t.sportType === 'Vôlei' ? 'rose' : (t.sportType === 'Basquete' ? 'basketball' : 'football')} 
                  size={16} 
                  color="#0066FF" 
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.tourneySportLabel}>{t.modalidade}</Text>
              </View>
            </View>

            <Text style={styles.tourneyName}>{t.nome}</Text>
            
            {/* Barra de Progresso do Torneio */}
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${(t.progresso || 0) * 100}%` }]} />
            </View>
          </TouchableOpacity>
        ))}

        {/* Card Criar Campeonato - somente para usuários logados */}
        {!isGuest && (
          <View style={styles.createTourneyCard}>
            <Ionicons name="add" size={24} color="#A1A1AA" style={{ marginBottom: 8 }} />
            <Text style={styles.createTourneyTitle}>Novo Campeonato Começando?</Text>
            <Text style={styles.createTourneySubtitle}>
              Não encontra seu campeonato? Crie uma nova chave e convide seu time.
            </Text>
            <TouchableOpacity 
              style={styles.createTourneyButton}
              onPress={() => router.push('/criar-campeonato' as any)}
              activeOpacity={0.8}
            >
              <Text style={styles.createTourneyButtonText}>Criar Campeonato</Text>
            </TouchableOpacity>
          </View>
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
  backButtonIcon: {
    marginRight: 12,
    padding: 4,
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0066FF',
    fontFamily: 'normal',
  },
  operatorAvatar: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
  },
  card: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  activeBadge: {
    backgroundColor: '#0066FF20',
    borderColor: '#0066FF',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  activeBadgeText: {
    color: '#0066FF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  sessionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sessionItem: {
    flex: 1,
  },
  sessionLabel: {
    fontSize: 10,
    color: '#71717A',
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  sessionValueTime: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0066FF',
  },
  sessionValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  operatorDivider: {
    height: 1,
    backgroundColor: '#27272A',
    marginBottom: 12,
  },
  operatorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  operatorLabel: {
    fontSize: 10,
    color: '#71717A',
    fontWeight: '600',
  },
  operatorName: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 10,
    marginBottom: 12,
  },
  matchProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  liveClockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF444420',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  redDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
    marginRight: 6,
  },
  liveClockText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: 'bold',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    color: '#A1A1AA',
    fontSize: 12,
  },
  teamsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 20,
  },
  teamContainer: {
    alignItems: 'center',
    width: 100,
  },
  teamLogoBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#27272A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#3F3F46',
  },
  teamName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
    textAlign: 'center',
  },
  teamScore: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  vsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#71717A',
  },
  manageScoreButton: {
    flexDirection: 'row',
    backgroundColor: '#0066FF',
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manageScoreButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 20,
  },
  emptyCardText: {
    color: '#71717A',
    fontSize: 14,
  },
  filterPillsContainer: {
    paddingBottom: 16,
    gap: 8,
  },
  filterPill: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  filterPillActive: {
    backgroundColor: '#0066FF20',
    borderColor: '#0066FF',
  },
  filterPillText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '500',
  },
  filterPillTextActive: {
    color: '#0066FF',
    fontWeight: 'bold',
  },
  upcomingCard: {
    backgroundColor: '#18181B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  upcomingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  upcomingInfo: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '500',
  },
  upcomingVenueBadge: {
    backgroundColor: '#27272A',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  upcomingVenueText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  upcomingTeamsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  upcomingTeam: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  upcomingShieldPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#27272A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  upcomingTeamName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  upcomingVs: {
    color: '#71717A',
    fontSize: 12,
    fontWeight: 'bold',
    marginHorizontal: 12,
  },
  prepareMatchButton: {
    borderWidth: 1,
    borderColor: '#27272A',
    backgroundColor: '#0C0C0E',
    height: 40,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  prepareMatchButtonText: {
    color: '#0066FF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  fabButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0066FF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  // --- ESTILOS TOURNAMENT HUB (TELA 3) ---
  bannerCard: {
    backgroundColor: '#1E1B4B', // fundo indigo escuro
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#312E81',
  },
  bannerBackgroundOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
    opacity: 0.4,
  },
  bannerBadgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    zIndex: 1,
  },
  bannerLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0066FF20',
    borderColor: '#0066FF',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  blueDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0066FF',
    marginRight: 6,
  },
  bannerLiveBadgeText: {
    color: '#0066FF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  bannerSportBadge: {
    backgroundColor: '#27272A90',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  bannerSportBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
    zIndex: 1,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#D1D5DB',
    marginBottom: 20,
    zIndex: 1,
  },
  bannerStartButton: {
    flexDirection: 'row',
    backgroundColor: '#0066FF',
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  bannerStartButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  summaryCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryIconContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  summaryLabel: {
    color: '#A1A1AA',
    fontSize: 14,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#27272A',
  },
  teamsStatusCard: {
    backgroundColor: '#18181B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  teamsStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  peopleIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0066FF15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  teamsStatusTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  teamsStatusSubtitle: {
    color: '#71717A',
    fontSize: 12,
    marginTop: 2,
  },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  scheduleTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  phaseBadge: {
    backgroundColor: '#27272A',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  phaseBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  viewChampionshipLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewChampionshipText: {
    color: '#0066FF',
    fontSize: 13,
    fontWeight: '600',
  },
  scheduleMatchCard: {
    backgroundColor: '#0C0C0E',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    padding: 12,
  },
  scheduleMatchMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  scheduleMatchNumber: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '600',
  },
  soonBadge: {
    backgroundColor: '#27272A',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  soonBadgeText: {
    color: '#A1A1AA',
    fontSize: 10,
  },
  scheduleTeamRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  scheduleTeamLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scheduleTeamName: {
    color: '#FFFFFF',
    fontSize: 13,
    marginLeft: 8,
  },
  scheduleScore: {
    color: '#71717A',
    fontSize: 13,
    fontWeight: 'bold',
  },
  confirmedHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  confirmedCountBadge: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  confirmedCountText: {
    color: '#A1A1AA',
    fontSize: 11,
  },
  confirmedContainer: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 30,
  },
  confirmedTeamItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
  },
  confirmedTeamLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmedTeamName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmedTeamDetail: {
    color: '#71717A',
    fontSize: 12,
    marginTop: 2,
  },
  viewAllTeamsButton: {
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  viewAllTeamsButtonText: {
    color: '#0066FF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  setsDetailContainer: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
    backgroundColor: '#0C0C0E',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  setsDetailText: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '600',
  },
  // Campeonatos Ativos styles
  titleText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  activeTourneyCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  tourneyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tourneyBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#27272A',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tourneySportLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  tourneyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#0C0C0E',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#0066FF',
    borderRadius: 3,
  },
  createTourneyCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    borderStyle: 'dashed',
  },
  createTourneyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  createTourneySubtitle: {
    fontSize: 13,
    color: '#71717A',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 18,
  },
  createTourneyButton: {
    backgroundColor: '#0066FF',
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createTourneyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ── Estilos do Modal "Criar Partida" ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#18181B',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '85%',
    borderTopWidth: 1,
    borderColor: '#27272A',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A1A1AA',
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  modalInput: {
    backgroundColor: '#0C0C0E',
    borderWidth: 1.5,
    borderColor: '#27272A',
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 4,
  },
  modalVsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 12,
  },
  modalVsDivider: {
    flex: 1,
    height: 1,
    backgroundColor: '#27272A',
  },
  modalVsText: {
    color: '#0066FF',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  modalModalidadeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  modalModalidadePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C0C0E',
    borderWidth: 1.5,
    borderColor: '#27272A',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  modalModalidadePillActive: {
    backgroundColor: '#0066FF20',
    borderColor: '#0066FF',
  },
  modalModalidadePillText: {
    color: '#71717A',
    fontSize: 13,
    fontWeight: '600',
  },
  modalModalidadePillTextActive: {
    color: '#FFFFFF',
  },
  modalConfirmButton: {
    flexDirection: 'row',
    backgroundColor: '#0066FF',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  modalConfirmButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  modalCancelButton: {
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  modalCancelButtonText: {
    color: '#71717A',
    fontSize: 14,
    fontWeight: '600',
  },
  modalGeneroRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  modalGeneroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#0C0C0E',
    borderWidth: 1.5,
    borderColor: '#27272A',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  modalGeneroPillActive: {
    backgroundColor: '#7C3AED20',
    borderColor: '#7C3AED',
  },
});
