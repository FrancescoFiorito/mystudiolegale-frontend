import React from "react";
import { View, Text, Pressable, FlatList, NativeSyntheticEvent, NativeScrollEvent } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { chiudiTastiera } from "@/src/utils/tastiera";
import { SPACING, RADIUS } from "@/src/theme";

const MESI_IT = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
const ALTEZZA_VOCE = 40;
const VOCI_VISIBILI = 5;
const ALTEZZA_RUOTA = ALTEZZA_VOCE * VOCI_VISIBILI;
const PADDING_RUOTA = (ALTEZZA_RUOTA - ALTEZZA_VOCE) / 2;
const ANNO_MIN = 1940;
const ANNO_MAX = new Date().getFullYear() + 5;
const ANNI = Array.from({ length: ANNO_MAX - ANNO_MIN + 1 }, (_, i) => ANNO_MIN + i);

function parti(value: string): { mese: number; anno: number } {
  const [a, m] = (value || "").split("-").map(Number);
  const oggi = new Date();
  return {
    mese: m >= 1 && m <= 12 ? m : oggi.getMonth() + 1,
    anno: a >= ANNO_MIN && a <= ANNO_MAX ? a : oggi.getFullYear(),
  };
}

// Una singola "ruota" scorrevole (mese o anno): stesso principio dello
// spinner nativo usato da DataInput, ma implementata a mano perché
// @react-native-community/datetimepicker non offre un modo che mostri solo
// mese e anno (ha solo "date" con giorno incluso).
function Ruota<T>({
  voci, etichetta, selezionata, onSeleziona, testID, accessibilityLabel,
}: {
  voci: T[];
  etichetta: (v: T) => string;
  selezionata: T;
  onSeleziona: (v: T) => void;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const { t } = useTheme();
  const ref = React.useRef<FlatList<T>>(null);
  const indiceIniziale = Math.max(0, voci.findIndex((v) => v === selezionata));
  // Il prop contentOffset posiziona la lista solo se FlatList conosce già
  // l'altezza di tutto il contenuto che precede quel punto: per liste
  // lunghe (gli anni sono ~90 voci, i mesi solo 12) l'offset iniziale può
  // ricadere ben oltre quello che FlatList ha misurato finora, e viene
  // allora silenziosamente ignorato — la ruota degli anni restava sempre
  // ferma sulle prime voci (1940 in su) qualunque fosse il valore
  // selezionato, da cui il bug di selezione sulla sola ruota degli anni.
  // getItemLayout toglie il bisogno di misurare (altezza di ogni voce
  // già nota e fissa), rendendo affidabile anche lo scrollToOffset fatto
  // qui sotto subito al montaggio.
  React.useEffect(() => {
    ref.current?.scrollToOffset({ offset: indiceIniziale * ALTEZZA_VOCE, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Un tocco su una voce scorre la lista fino a lì programmaticamente
  // (scrollToOffset), il che genera anch'esso un evento onMomentumScrollEnd:
  // senza questa guardia quell'evento ricalcolava la voce dalla posizione
  // finale dello scroll, spesso diversa (di una voce) da quella toccata per
  // via della fisica dello scroll nativo — da cui il bug "il tocco seleziona
  // la voce successiva invece di quella toccata". Un tentativo precedente
  // distingueva un trascinamento reale (onScrollBeginDrag) da uno scroll
  // avviato dal codice, ma un tocco può comunque generare un piccolissimo
  // spostamento che onScrollBeginDrag scambia per un trascinamento vero —
  // da cui il bug che persisteva sul tocco (mentre lo scroll manuale, che
  // non passa da questa funzione, ha sempre funzionato). Qui si marca
  // invece esplicitamente, nel momento stesso del tocco, che il PROSSIMO
  // evento di fine scroll è una sua conseguenza e va ignorato: non importa
  // più come quell'evento viene classificato. Il timeout e' una rete di
  // sicurezza per il caso limite in cui si tocchi la voce già selezionata
  // (nessuno scroll da fare, quindi nessun evento di fine scroll da
  // ignorare): senza di esso la guardia resterebbe armata per sempre,
  // ignorando per sbaglio anche il prossimo scroll manuale.
  const ignoraProssimoFineScroll = React.useRef(false);

  const scorri = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (ignoraProssimoFineScroll.current) {
      ignoraProssimoFineScroll.current = false;
      return;
    }
    const indice = Math.round(e.nativeEvent.contentOffset.y / ALTEZZA_VOCE);
    const v = voci[Math.max(0, Math.min(voci.length - 1, indice))];
    if (v !== undefined && v !== selezionata) onSeleziona(v);
  };

  const tocca = (indice: number) => {
    ignoraProssimoFineScroll.current = true;
    ref.current?.scrollToOffset({ offset: indice * ALTEZZA_VOCE, animated: true });
    onSeleziona(voci[indice]);
    setTimeout(() => { ignoraProssimoFineScroll.current = false; }, 400);
  };

  return (
    <View style={{ flex: 1, height: ALTEZZA_RUOTA }}>
      <View pointerEvents="none" style={{
        position: "absolute", top: PADDING_RUOTA, left: 4, right: 4, height: ALTEZZA_VOCE,
        backgroundColor: t.brandSecondary, borderRadius: RADIUS.sm,
      }} />
      <FlatList
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: etichetta(selezionata) }}
        ref={ref}
        data={voci}
        keyExtractor={(v) => String(v)}
        showsVerticalScrollIndicator={false}
        snapToInterval={ALTEZZA_VOCE}
        decelerationRate="fast"
        getItemLayout={(_, index) => ({ length: ALTEZZA_VOCE, offset: PADDING_RUOTA + index * ALTEZZA_VOCE, index })}
        contentContainerStyle={{ paddingVertical: PADDING_RUOTA }}
        onMomentumScrollEnd={scorri}
        renderItem={({ item, index }) => (
          <Pressable onPress={() => tocca(index)} accessibilityRole="button" accessibilityLabel={etichetta(item)} accessibilityState={{ selected: item === selezionata }} style={{ height: ALTEZZA_VOCE, alignItems: "center", justifyContent: "center" }}>
            <Text style={{
              fontSize: 15, color: item === selezionata ? t.brand : t.onSurface,
              fontWeight: item === selezionata ? "700" : "400",
            }}>
              {etichetta(item)}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

// Selettore di mese e anno, senza giorno: usato ovunque il backend lo ignora
// (adeguamento canone, devalutazione, inflazione, rivalutazione TFR), al
// posto di un DataInput completo (che farebbe scegliere un giorno inutile) o
// di due campi separati scelta+numero. Si apre e si chiude come DataInput
// (si tocca il campo, si apre in sede, "Fatto" per chiudere), ma con due
// ruote (mese, anno) invece delle tre native giorno/mese/anno. value/onChange
// usano il formato "AAAA-MM".
export default function MeseAnnoInput({
  value, onChange, testID, accessibilityLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const { t } = useTheme();
  const [aperto, setAperto] = React.useState(false);
  const { mese, anno } = parti(value);

  return (
    <View>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? "Mese e anno"}
        accessibilityState={{ expanded: aperto }}
        onPress={() => { chiudiTastiera(); setAperto(!aperto); }}
        style={{
          flexDirection: "row", alignItems: "center", justifyContent: "space-between",
          borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
          backgroundColor: t.surfaceSecondary, borderColor: t.border,
        }}
      >
        <Text style={{ color: t.onSurface, fontSize: 14, fontVariant: ["tabular-nums"] }}>
          {MESI_IT[mese - 1]} {anno}
        </Text>
        <Feather name="calendar" size={16} color={t.onSurfaceTertiary} />
      </Pressable>
      {aperto ? (
        <View style={{ marginTop: SPACING.xs, borderWidth: 1, borderRadius: RADIUS.md, borderColor: t.border, backgroundColor: t.surface, overflow: "hidden" }}>
          <View style={{ flexDirection: "row" }}>
            <Ruota
              testID={testID ? `${testID}-mese` : undefined}
              accessibilityLabel="Mese"
              voci={Array.from({ length: 12 }, (_, i) => i + 1)}
              etichetta={(m) => MESI_IT[m - 1]}
              selezionata={mese}
              onSeleziona={(m) => onChange(`${anno}-${String(m).padStart(2, "0")}`)}
            />
            <Ruota
              testID={testID ? `${testID}-anno` : undefined}
              accessibilityLabel="Anno"
              voci={ANNI}
              etichetta={(a) => String(a)}
              selezionata={anno}
              onSeleziona={(a) => onChange(`${a}-${String(mese).padStart(2, "0")}`)}
            />
          </View>
          <Pressable testID={testID ? `${testID}-fatto` : undefined} accessibilityRole="button" onPress={() => setAperto(false)} style={{ paddingVertical: SPACING.sm, alignItems: "center", borderTopWidth: 1, borderTopColor: t.border }}>
            <Text style={{ color: t.brand, fontWeight: "700" }}>Fatto</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
