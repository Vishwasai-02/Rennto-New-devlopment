import React from 'react';
import { View, Image } from 'react-native';
import { styles } from '../css/OwnerDashboard.styles';

export const PinIcon = () => (
  <View style={styles.pinIconWrap}>
    <View style={styles.pinHead} />
    <View style={styles.pinTip} />
  </View>
);

export const BellIcon = () => (
  <View style={styles.bellIconWrap}>
    <View style={styles.bellDome} />
    <View style={styles.bellRim} />
    <View style={styles.bellClapper} />
  </View>
);

export const AvatarHouseLogo = () => (
  <Image
    source={require('../../../../../../assets/icons/home-logo.png')}
    style={styles.avatarLogoImage}
    resizeMode="contain"
  />
);

export const GridDotsIcon = () => (
  <View style={styles.gridBox}>
    {[0, 1, 2].map((r) => (
      <View key={r} style={styles.gridRow}>
        {[0, 1, 2].map((c) => (
          <View key={c} style={styles.gridDot} />
        ))}
      </View>
    ))}
  </View>
);

export const OccupiedUsersIcon = () => (
  <View style={styles.occupiedUsersWrap}>
    <View style={[styles.occupiedSingleUser, { marginRight: -3 }]}>
      <View style={styles.occupiedUserHead} />
      <View style={styles.occupiedUserBody} />
    </View>
    <View style={[styles.occupiedSingleUser, { marginLeft: -3 }]}>
      <View style={styles.occupiedUserHead} />
      <View style={styles.occupiedUserBody} />
    </View>
  </View>
);

export const VacantHouseIcon = () => (
  <View style={styles.vacantHouseWrap}>
    <View style={styles.vacantRoof} />
    <View style={styles.vacantBase}>
      <View style={styles.vacantDoor} />
    </View>
  </View>
);

export const BuildingIcon = () => (
  <View style={styles.buildingIconWrap}>
    <View style={styles.buildingTower}>
      <View style={styles.buildingRow}>
        <View style={styles.buildingWindow} />
        <View style={styles.buildingWindow} />
      </View>
      <View style={styles.buildingRow}>
        <View style={styles.buildingWindow} />
        <View style={styles.buildingWindow} />
      </View>
    </View>
    <View style={styles.buildingWing} />
  </View>
);

export const ListIcon = () => (
  <View style={styles.listIconWrap}>
    {[0, 1, 2].map((i) => (
      <View key={i} style={styles.listIconRow}>
        <View style={styles.listBullet} />
        <View style={styles.listLine} />
      </View>
    ))}
  </View>
);

export const EditPencilIcon = () => (
  <View style={styles.pencilWrap}>
    <View style={styles.pencilTip} />
    <View style={styles.pencilBody} />
  </View>
);

export const ChevronIcon = ({ isDown }: { isDown: boolean }) => (
  <View style={styles.chevronWrap}>
    <View style={isDown ? styles.chevronDown : styles.chevronUp} />
  </View>
);

export const EmptyTenantsIcon = () => (
  <View style={styles.emptyTenantsWrap}>
    <View style={[styles.emptyUserCol, { marginRight: -6, zIndex: 2 }]}>
      <View style={styles.emptyHead} />
      <View style={styles.emptyBody} />
    </View>
    <View style={[styles.emptyUserCol, { marginLeft: -6, zIndex: 1 }]}>
      <View style={[styles.emptyHead, styles.emptyHeadSmall]} />
      <View style={[styles.emptyBody, styles.emptyBodySmall]} />
    </View>
  </View>
);

export const NavHomeIcon = ({ active }: { active: boolean }) => {
  const color = active ? '#7C3AED' : '#64748B';
  return (
    <View style={styles.navIconBox}>
      <View style={[styles.navHomeRoof, { borderBottomColor: color }]} />
      <View style={[styles.navHomeBase, { borderColor: color }]}>
        <View style={[styles.navHomeDoor, { backgroundColor: color }]} />
      </View>
    </View>
  );
};

export const NavIssuesIcon = ({ active }: { active: boolean }) => {
  const color = active ? '#7C3AED' : '#64748B';
  return (
    <View style={styles.navIconBox}>
      <View style={[styles.navToolCross, { backgroundColor: color, transform: [{ rotate: '45deg' }] }]} />
      <View style={[styles.navToolCross, { backgroundColor: color, transform: [{ rotate: '-45deg' }] }]} />
    </View>
  );
};

export const NavPaymentsIcon = ({ active }: { active: boolean }) => {
  const color = active ? '#7C3AED' : '#64748B';
  return (
    <View style={styles.navIconBox}>
      <View style={[styles.navCardOutline, { borderColor: color }]}>
        <View style={[styles.navCardStripe, { backgroundColor: color }]} />
      </View>
    </View>
  );
};

export const NavAccountIcon = ({ active }: { active: boolean }) => {
  const color = active ? '#7C3AED' : '#64748B';
  return (
    <View style={styles.navIconBox}>
      <View style={[styles.navAccHead, { backgroundColor: color }]} />
      <View style={[styles.navAccBody, { backgroundColor: color }]} />
    </View>
  );
};
