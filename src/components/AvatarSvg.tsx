import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Polygon, Rect } from 'react-native-svg';
import { AvatarId } from '../types';

export const AVATAR_LIST: { id: AvatarId; label: string }[] = [
  { id: 'apex_croc', label: 'Apex Croc' },
  { id: 'baby_croc', label: 'Baby Croc' },
  { id: 'sunglasses_croc', label: 'Swamp Shades' },
  { id: 'gold_chain_croc', label: 'Gold Chain' },
  { id: 'fortuner_pearl', label: 'Pearl SUV' },
  { id: 'fortuner_mud', label: 'Mud Runner' },
  { id: 'dagger_emblem', label: 'Dagger VIP' },
  { id: 'swamp_crown', label: 'Bayou King' },
];

interface AvatarSvgProps {
  avatarId: AvatarId;
  size?: number;
  borderColor?: string;
}

export const AvatarSvg: React.FC<AvatarSvgProps> = ({
  avatarId,
  size = 48,
  borderColor = '#14241B',
}) => {
  const renderArt = () => {
    switch (avatarId) {
      case 'baby_croc':
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#D8F1DF" />
            <Ellipse cx="32" cy="39" rx="20" ry="15" fill="#2ECC71" stroke="#14241B" strokeWidth="2.5" />
            <Circle cx="24" cy="25" r="7" fill="#FFFFFF" stroke="#14241B" strokeWidth="2.5" />
            <Circle cx="40" cy="25" r="7" fill="#FFFFFF" stroke="#14241B" strokeWidth="2.5" />
            <Circle cx="25" cy="25" r="3" fill="#14241B" />
            <Circle cx="41" cy="25" r="3" fill="#14241B" />
            <Path d="M18 42 Q32 50 46 42" fill="none" stroke="#14241B" strokeWidth="2.5" strokeLinecap="round" />
            <Polygon points="24,44 27,49 30,44" fill="#FFFFFF" stroke="#14241B" strokeWidth="1.5" />
            <Polygon points="35,44 38,49 41,44" fill="#FFFFFF" stroke="#14241B" strokeWidth="1.5" />
          </>
        );
      case 'sunglasses_croc':
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#F1C40F" />
            <Ellipse cx="32" cy="38" rx="21" ry="16" fill="#27AE60" stroke="#14241B" strokeWidth="2.5" />
            <Rect x="13" y="22" width="17" height="11" rx="3" fill="#0F1419" stroke="#14241B" strokeWidth="2" />
            <Rect x="34" y="22" width="17" height="11" rx="3" fill="#0F1419" stroke="#14241B" strokeWidth="2" />
            <Rect x="30" y="25" width="4" height="3" fill="#14241B" />
            <Path d="M16 25 L22 25" stroke="#39E58C" strokeWidth="2" strokeLinecap="round" />
            <Path d="M37 25 L43 25" stroke="#39E58C" strokeWidth="2" strokeLinecap="round" />
            <Path d="M20 43 Q32 50 44 43" fill="none" stroke="#14241B" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case 'gold_chain_croc':
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#1A2821" />
            <Ellipse cx="32" cy="34" rx="19" ry="15" fill="#2ECC71" stroke="#14241B" strokeWidth="2.5" />
            <Circle cx="25" cy="24" r="5" fill="#FFFFFF" stroke="#14241B" strokeWidth="2" />
            <Circle cx="39" cy="24" r="5" fill="#FFFFFF" stroke="#14241B" strokeWidth="2" />
            <Circle cx="25" cy="24" r="2.2" fill="#14241B" />
            <Circle cx="39" cy="24" r="2.2" fill="#14241B" />
            <Path d="M18 48 Q32 58 46 48" fill="none" stroke="#F1C40F" strokeWidth="4.5" strokeLinecap="round" />
            <Circle cx="32" cy="54" r="4" fill="#F1C40F" stroke="#14241B" strokeWidth="1.8" />
          </>
        );
      case 'fortuner_pearl':
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#EBF7EE" />
            <Rect x="12" y="24" width="40" height="22" rx="6" fill="#F8FAF9" stroke="#14241B" strokeWidth="2.5" />
            <Rect x="18" y="15" width="28" height="12" rx="4" fill="#2C3E50" stroke="#14241B" strokeWidth="2.5" />
            <Rect x="15" y="30" width="8" height="5" rx="2" fill="#00E5FF" stroke="#14241B" strokeWidth="1.5" />
            <Rect x="41" y="30" width="8" height="5" rx="2" fill="#00E5FF" stroke="#14241B" strokeWidth="1.5" />
            <Rect x="25" y="31" width="14" height="7" rx="2" fill="#14241B" />
            <Rect x="15" y="45" width="9" height="8" rx="2" fill="#14241B" />
            <Rect x="40" y="45" width="9" height="8" rx="2" fill="#14241B" />
          </>
        );
      case 'fortuner_mud':
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#F7F1E3" />
            <Rect x="0" y="46" width="64" height="18" fill="#7D5A3B" />
            <Rect x="12" y="23" width="40" height="22" rx="6" fill="#E67E22" stroke="#14241B" strokeWidth="2.5" />
            <Rect x="18" y="14" width="28" height="12" rx="4" fill="#14241B" stroke="#14241B" strokeWidth="2.5" />
            <Rect x="15" y="29" width="8" height="5" rx="2" fill="#F1C40F" stroke="#14241B" strokeWidth="1.5" />
            <Rect x="41" y="29" width="8" height="5" rx="2" fill="#F1C40F" stroke="#14241B" strokeWidth="1.5" />
            <Rect x="25" y="30" width="14" height="7" rx="2" fill="#14241B" />
            <Circle cx="19" cy="48" r="5" fill="#14241B" />
            <Circle cx="45" cy="48" r="5" fill="#14241B" />
          </>
        );
      case 'dagger_emblem':
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#0F1419" />
            <Polygon points="32,10 38,38 32,46 26,38" fill="#2ECC71" stroke="#EBF7EE" strokeWidth="2" />
            <Rect x="21" y="37" width="22" height="5" rx="2" fill="#F1C40F" stroke="#14241B" strokeWidth="1.5" />
            <Rect x="29" y="42" width="6" height="12" rx="2" fill="#95A5A6" stroke="#14241B" strokeWidth="1.5" />
          </>
        );
      case 'swamp_crown':
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#2ECC71" />
            <Polygon
              points="12,44 16,22 26,32 32,16 38,32 48,22 52,44"
              fill="#F1C40F"
              stroke="#14241B"
              strokeWidth="2.5"
            />
            <Rect x="12" y="44" width="40" height="7" rx="2" fill="#F39C12" stroke="#14241B" strokeWidth="2.5" />
          </>
        );
      case 'apex_croc':
      default:
        return (
          <>
            <Rect x="0" y="0" width="64" height="64" fill="#2ECC71" />
            <Path
              d="M10 42 Q12 22 32 22 Q52 22 54 42 Q54 52 32 52 Q10 52 10 42 Z"
              fill="#1E8449"
              stroke="#14241B"
              strokeWidth="2.5"
            />
            <Circle cx="23" cy="24" r="6" fill="#F1C40F" stroke="#14241B" strokeWidth="2.2" />
            <Circle cx="41" cy="24" r="6" fill="#F1C40F" stroke="#14241B" strokeWidth="2.2" />
            <Rect x="22" y="21" width="2.5" height="6" fill="#14241B" />
            <Rect x="40" y="21" width="2.5" height="6" fill="#14241B" />
            <Path d="M16 40 L48 40" stroke="#14241B" strokeWidth="2.5" />
            <Polygon points="20,40 23,46 26,40" fill="#FFFFFF" stroke="#14241B" strokeWidth="1.4" />
            <Polygon points="29,40 32,46 35,40" fill="#FFFFFF" stroke="#14241B" strokeWidth="1.4" />
            <Polygon points="38,40 41,46 44,40" fill="#FFFFFF" stroke="#14241B" strokeWidth="1.4" />
          </>
        );
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size * 0.34,
          borderColor,
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 64 64">
        {renderArt()}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderWidth: 2.5,
  },
});
