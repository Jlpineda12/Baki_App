import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { CEFR_LEVEL_META } from '@lingopulse/shared';
import { Text, TextInput } from '../../i18n';
import { useGame, type PlayerAccount } from '../../context/GameContext';
import { BakiBuddy, BakiMiniShape } from '../../components/BakiBuddy';
import { AnimatedMiniFlame } from '../../components/FireStreakCard';
import { FlatIcon } from '../../components/FlatIcons';
import { haptic, PressableScale, Reveal } from '../../components/motion';
import { Button, ui } from '../../components/ui';
import { levelFromXp, normalizePet, type PetConfig } from '../../game/pet';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME, TYPE } from '../../theme/colors';
import { styles } from './authStyles';

/**
 * Acceso de perfiles existentes (100% flat con BakiBuddy, cero 3D).
 */
export function LoginStep({
  fallbackPet,
  onBack,
  onCreateNew,
}: {
  fallbackPet: PetConfig;
  onBack: () => void;
  onCreateNew: () => void;
}) {
  const { accounts, loginWithAccount, loginWithCloud } = useGame();
  const [selectedAccount, setSelectedAccount] = useState<PlayerAccount | null>(accounts[0] ?? null);
  const [showManualLogin, setShowManualLogin] = useState(accounts.length === 0);
  const [loginInput, setLoginInput] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [happy, setHappy] = useState(false);

  const handleQuickAccountSelect = (acc: PlayerAccount) => {
    setLoginError(null);
    setSelectedAccount(acc);
    if (!acc.pin) {
      haptic('success');
      loginWithAccount(acc.id);
    } else {
      setLoginInput(acc.handle);
      setLoginPin('');
    }
  };

  const handleManualLogin = async () => {
    if (busy) return;
    setLoginError(null);
    setBusy(true);
    try {
      const identifier =
        selectedAccount && (!loginInput.trim() || loginInput === selectedAccount.handle)
          ? selectedAccount.handle
          : loginInput;
      const res = await loginWithCloud(identifier, loginPin);
      if (!res.ok) setLoginError(res.error ?? 'No se pudo iniciar sesión.');
      else haptic('success');
    } finally {
      setBusy(false);
    }
  };

  const previewAcc = selectedAccount ?? accounts[0] ?? null;
  const previewPet: PetConfig = previewAcc
      ? normalizePet({
          name: previewAcc.petSummary.name,
          species: previewAcc.petSummary.species,
          bodyColor: previewAcc.petSummary.bodyColor,
          bellyColor: '#FFF5D6',
          eyeStyle: 'round',
          accessory: 'none',
        })
    : fallbackPet;

  return (
    <View style={{ flex: 1, backgroundColor: THEME.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.openCanvasContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topNavRow}>
          <PressableScale onPress={onBack} style={styles.roundNavBtn} accessibilityLabel="Volver">
            <FlatIcon name="arrow-left" size={20} color={THEME.ink} />
          </PressableScale>
          <View style={{ width: 42 }} />
        </View>

        <Reveal index={0} style={styles.centerHeroBlock}>
          <View style={local.heroStage}>
            <BakiBuddy
              config={previewPet}
              mood={happy ? 'celebrate' : 'happy'}
              state={happy ? 'celebrate' : 'idle'}
              size={146}
              onTap={() => {
                setHappy(true);
                setTimeout(() => setHappy(false), 900);
              }}
            />
          </View>
          <Text style={local.title}>Elige tu perfil</Text>
          <Text style={local.sub}>Inicia sesión con tu @usuario y PIN desde cualquier celular o computador.</Text>
        </Reveal>

        {accounts.length > 0 ? (
          <Reveal index={1} style={{ width: '100%', gap: 10 }}>
            {accounts.map((acc) => {
              const isSelected = selectedAccount?.id === acc.id;
              const playerLvl = levelFromXp(acc.statsSummary.xp);
              return (
                <PressableScale
                  key={acc.id}
                  onPress={() => handleQuickAccountSelect(acc)}
                  style={[styles.floatingAccountPill, isSelected && styles.floatingAccountPillSelected, SHADOW.card]}
                >
                  <View style={[local.petAvatar, { backgroundColor: PASTEL.violet }]}>
                    <BakiMiniShape
                      shapeId={acc.petSummary.bakiShape ?? 'chocoramo'}
                      color={acc.petSummary.bodyColor}
                      accessory={acc.petSummary.accessory as any}
                      eyeStyle={acc.petSummary.eyeStyle as any}
                      eyeColor={acc.petSummary.eyeColor}
                      size={36}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={ui.row}>
                      <Text style={styles.accountName}>{acc.playerName}</Text>
                      <View style={[styles.accountLevelChip, { backgroundColor: `${CEFR_LEVEL_META[acc.statsSummary.level].color}20` }]}>
                        <Text style={[styles.accountLevelChipText, { color: CEFR_LEVEL_META[acc.statsSummary.level].color }]}>
                          {acc.statsSummary.level}
                        </Text>
                      </View>
                      {acc.pin ? <FlatIcon name="lock" size={13} color={THEME.ink3} /> : null}
                    </View>
                    <Text style={styles.accountSub}>
                      {acc.petSummary.name} · Nv. {playerLvl} · {acc.statsSummary.xp} XP
                    </Text>
                  </View>
                  <View style={styles.accountFlameBox}>
                    <AnimatedMiniFlame lit={acc.statsSummary.streak > 0} size={24} />
                    <Text style={styles.accountFlameDays}>{acc.statsSummary.streak}d</Text>
                  </View>
                </PressableScale>
              );
            })}

            {selectedAccount?.pin ? (
              <View style={styles.openPinSheet}>
                <Text style={TYPE.headline}>PIN de {selectedAccount.playerName}</Text>
                <TextInput
                  value={loginPin}
                  onChangeText={setLoginPin}
                  placeholder="Ingresa tu PIN"
                  placeholderTextColor={THEME.ink3}
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={8}
                  style={styles.pillInput}
                />
                {loginError ? <Text style={styles.errorText}>{loginError}</Text> : null}
                <Button
                  label={busy ? 'Sincronizando…' : `Entrar como ${selectedAccount.playerName}`}
                  icon="arrow-right"
                  disabled={busy}
                  onPress={handleManualLogin}
                />
              </View>
            ) : null}
          </Reveal>
        ) : null}

        <Reveal index={2} style={{ width: '100%', gap: 12 }}>
          {accounts.length > 0 && !showManualLogin ? (
            <Button label="Ingresar con otro @usuario" icon="user" variant="secondary" onPress={() => setShowManualLogin(true)} />
          ) : (
            <View style={styles.openFormBox}>
              <TextInput
                value={loginInput}
                onChangeText={(t) => {
                  setLoginInput(t);
                  setLoginError(null);
                }}
                placeholder="Tu nombre o @usuario"
                placeholderTextColor={THEME.ink3}
                autoCapitalize="none"
                style={styles.pillInput}
              />
              <TextInput
                value={loginPin}
                onChangeText={(t) => {
                  setLoginPin(t.replace(/\D/g, '').slice(0, 8));
                  setLoginError(null);
                }}
                placeholder="PIN de 4 dígitos"
                placeholderTextColor={THEME.ink3}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={8}
                style={styles.pillInput}
              />
              {loginError ? <Text style={styles.errorText}>{loginError}</Text> : null}
              <Button
                label={busy ? 'Buscando tu cuenta…' : 'Entrar a mi cuenta'}
                icon="arrow-right"
                disabled={busy}
                onPress={handleManualLogin}
              />
            </View>
          )}
          <Button label="Crear nuevo perfil" icon="sparkle" variant="ghost" onPress={onCreateNew} />
        </Reveal>
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  heroStage: {
    width: '100%',
    backgroundColor: PASTEL.violet,
    borderRadius: 30,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
  },
  sub: {
    fontFamily: FONTS.semi,
    fontSize: 14,
    color: THEME.ink2,
    textAlign: 'center',
  },
  petAvatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
