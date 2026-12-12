// FLAT CARTOON GROUND (from Short #14; proven on Short #13): a flat-colour plane laid 3 cm over a kit's realistic floor (photo cobbles,
// leaf lawn, wet asphalt) so the ground matches the inked cast. Outdoor kits only: an interior's floor plane would poke through its walls.
import React from 'react';
import type {V3} from '../core/clock';

export const FlatGround: React.FC<{at: V3; color: string; size?: number}> = ({at, color, size = 80}) => (
  <mesh position={[at[0], 0.03, at[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshStandardMaterial color={color} roughness={1} metalness={0} /></mesh>
);
/** suggested flat colours per outdoor kit (warm key light pushes greens toward yellow: keep them cool) */
export const FLAT_GROUND_COLOURS: Record<string, string> = {wetStreetNight: '#5d5a63', backStreetNight: '#6d6460', autumnPark: '#4f8a62'};
