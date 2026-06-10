import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  FlatList,
  Image,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';

export default function CriarCampeonatoScreen() {
  const router = useRouter();
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setIsGuest(true);
        Alert.alert('Acesso Restrito', 'Faça login ou cadastre-se para criar um campeonato.', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      }
    };
    checkUser();
  }, []);

  // Estados dos Campos
  const [nome, setNome] = useState('');
  const [modalidade, setModalidade] = useState('');
  const [categoria, setCategoria] = useState('');
  const [competidores, setCompetidores] = useState('');
  const [dataInicio, setDataInicio] = useState('');

  // Estados para modais de seleção (Dropdowns)
  const [modalidadeVisible, setModalidadeVisible] = useState(false);
  const [categoriaVisible, setCategoriaVisible] = useState(false);

  const esportes = ['Futebol', 'Basquete', 'Vôlei', 'Handebol', 'Futsal'];
  const categorias = ['Masculino', 'Feminino', 'Misto', 'Livre'];

  const handleCreate = async () => {
    if (isGuest) {
      Alert.alert('Erro', 'Visitantes não podem criar campeonatos.');
      return;
    }
    if (!nome.trim()) {
      Alert.alert('Erro', 'Por favor, insira o nome do campeonato.');
      return;
    }
    if (!modalidade) {
      Alert.alert('Erro', 'Por favor, selecione a modalidade.');
      return;
    }
    if (!categoria) {
      Alert.alert('Erro', 'Por favor, selecione a categoria.');
      return;
    }
    if (!competidores.trim() || isNaN(Number(competidores))) {
      Alert.alert('Erro', 'Por favor, insira uma quantidade válida de competidores.');
      return;
    }
    if (!dataInicio.trim()) {
      Alert.alert('Erro', 'Por favor, insira a data de início.');
      return;
    }

    try {
      // 1. Carrega os campeonatos existentes
      const savedTournaments = await AsyncStorage.getItem('custom_tournaments');
      const tourneys = savedTournaments ? JSON.parse(savedTournaments) : [];

      // 2. Adiciona o novo
      const newTourney = {
        id: Date.now().toString(),
        nome: nome.trim(),
        modalidade: modalidade,
        categoria: categoria,
        competidores: Number(competidores),
        dataInicio: dataInicio.trim(),
        fase: 'FASE DE INSCRIÇÃO',
        progresso: 0.1, // Progresso inicial
      };

      tourneys.push(newTourney);

      // 3. Salva de volta
      await AsyncStorage.setItem('custom_tournaments', JSON.stringify(tourneys));

      Alert.alert('Sucesso', 'Campeonato criado com sucesso!', [
        {
          text: 'OK',
          onPress: () => {
            router.back();
          },
        },
      ]);
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível salvar o campeonato.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Image 
            source={require('../assets/images/logo.png')} 
            style={{ width: 28, height: 28, marginRight: 8, borderRadius: 14 }} 
          />
          <Text style={styles.headerTitle}>SportConnect</Text>
        </View>
        <View style={styles.avatarPlaceholder}>
          <Ionicons name="person-circle" size={32} color="#A1A1AA" />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Novo Campeonato</Text>
        <Text style={styles.subtitle}>Configure os detalhes para dar início à competição.</Text>

        {/* Formulário */}
        <View style={styles.formCard}>
          {/* Nome do Campeonato */}
          <Text style={styles.label}>Nome do Campeonato</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Ex: Copa Universitária 2024"
              placeholderTextColor="#71717A"
              value={nome}
              onChangeText={setNome}
            />
          </View>

          {/* Modalidade */}
          <Text style={styles.label}>Modalidade</Text>
          <TouchableOpacity
            style={styles.dropdownSelector}
            onPress={() => setModalidadeVisible(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.selectorText, !modalidade && styles.selectorPlaceholder]}>
              {modalidade || 'Selecione o esporte'}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#71717A" />
          </TouchableOpacity>

          {/* Categoria */}
          <Text style={styles.label}>Categoria</Text>
          <TouchableOpacity
            style={styles.dropdownSelector}
            onPress={() => setCategoriaVisible(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.selectorText, !categoria && styles.selectorPlaceholder]}>
              {categoria || 'Selecione a categoria'}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#71717A" />
          </TouchableOpacity>

          {/* Quantidade de Competidores */}
          <Text style={styles.label}>Quantidade de Competidores</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Ex: 16"
              placeholderTextColor="#71717A"
              keyboardType="number-pad"
              value={competidores}
              onChangeText={setCompetidores}
            />
          </View>

          {/* Data de Início */}
          <Text style={styles.label}>Data de Início</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="mm/dd/yyyy"
              placeholderTextColor="#71717A"
              value={dataInicio}
              onChangeText={setDataInicio}
            />
            <Ionicons name="calendar-outline" size={20} color="#71717A" style={{ marginLeft: 8 }} />
          </View>
        </View>

        {/* Botão de Criação */}
        <TouchableOpacity
          style={styles.createButton}
          onPress={handleCreate}
          activeOpacity={0.8}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.createButtonText}>Criar Campeonato</Text>
        </TouchableOpacity>

        {/* Dica Pro */}
        <View style={styles.proTipCard}>
          <View style={styles.proTipIconContainer}>
            <Ionicons name="information-circle" size={24} color="#0066FF" />
          </View>
          <View style={styles.proTipTextContainer}>
            <Text style={styles.proTipTitle}>Dica Pro</Text>
            <Text style={styles.proTipText}>
              Defina uma data de início com pelo menos 15 dias de antecedência para garantir que todos
              os times estudantis consigam realizar as inscrições a tempo.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Modal Modalidade */}
      <Modal
        visible={modalidadeVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalidadeVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalidadeVisible(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Selecione a Modalidade</Text>
            <FlatList
              data={esportes}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setModalidade(item);
                    setModalidadeVisible(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal Categoria */}
      <Modal
        visible={categoriaVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setCategoriaVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setCategoriaVisible(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Selecione a Categoria</Text>
            <FlatList
              data={categorias}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setCategoria(item);
                    setCategoriaVisible(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0066FF',
  },
  avatarPlaceholder: {
    padding: 4,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#A1A1AA',
    marginBottom: 24,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A1A1AA',
    marginBottom: 8,
    marginTop: 14,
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
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
  },
  dropdownSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0C0C0E',
    borderWidth: 1.5,
    borderColor: '#27272A',
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 16,
  },
  selectorText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  selectorPlaceholder: {
    color: '#71717A',
  },
  createButton: {
    flexDirection: 'row',
    backgroundColor: '#0066FF',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  proTipCard: {
    flexDirection: 'row',
    backgroundColor: '#0066FF10',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#0066FF25',
  },
  proTipIconContainer: {
    marginRight: 12,
    marginTop: 2,
  },
  proTipTextContainer: {
    flex: 1,
  },
  proTipTitle: {
    color: '#0066FF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  proTipText: {
    color: '#A1A1AA',
    fontSize: 12,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#27272A',
    width: '100%',
    maxHeight: '60%',
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
  },
  modalOptionText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
});
