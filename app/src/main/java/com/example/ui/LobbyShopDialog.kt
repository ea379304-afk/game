package com.example.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.model.CharacterSkinItem
import com.example.model.PlayerProgression
import com.example.model.ProgressionCatalog
import com.example.model.WeaponSkinItem
import com.example.ui.theme.DefenderCobalt
import com.example.ui.theme.GunmetalSurface
import com.example.ui.theme.MutedSteel
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SandstoneText
import com.example.ui.theme.SteelBorder
import com.example.ui.theme.SurfaceElevated
import com.example.ui.theme.TacticalAmber
import com.example.ui.theme.TacticalGreen

private enum class ShopTab(val label: String, val icon: ImageVector) {
    WEAPONS("Skins CS:GO", Icons.Default.Star),
    CHARACTERS("Personagens", Icons.Default.Person),
    RANKS("Patentes", Icons.Default.EmojiEvents),
}

private sealed interface PendingPurchase {
    val title: String
    val subtitle: String
    val price: Int
    val primaryColor: Color
    val secondaryColor: Color
    val accentColor: Color

    data class Weapon(val item: WeaponSkinItem) : PendingPurchase {
        override val title = item.name
        override val subtitle = "${item.weaponLabel} • ${item.descPt}"
        override val price = item.priceCoins
        override val primaryColor = item.hexColor(item.primaryHex)
        override val secondaryColor = item.hexColor(item.secondaryHex)
        override val accentColor = item.hexColor(item.accentHex)
    }

    data class Character(val item: CharacterSkinItem) : PendingPurchase {
        override val title = item.name
        override val subtitle = item.descPt
        override val price = item.priceCoins
        override val primaryColor = item.hexColor(item.vestHex)
        override val secondaryColor = item.hexColor(item.sleeveHex)
        override val accentColor = item.hexColor(item.accentHex)
    }
}

@Composable
fun LobbyShopDialog(
    progression: PlayerProgression,
    onBuyWeaponSkin: (String) -> Boolean,
    onEquipWeaponSkin: (String) -> Unit,
    onBuyCharSkin: (String) -> Boolean,
    onEquipCharSkin: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    var activeTab by remember { mutableIntStateOf(0) }
    var pendingPurchase by remember { mutableStateOf<PendingPurchase?>(null) }
    val tabs = ShopTab.entries

    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg.copy(alpha = 0.84f))
            .clickable(onClick = onDismiss)
            .padding(14.dp),
    ) {
        Surface(
            color = GunmetalSurface,
            shape = MaterialTheme.shapes.large,
            border = BorderStroke(1.dp, SteelBorder),
            modifier = Modifier
                .widthIn(max = 760.dp)
                .fillMaxWidth()
                .height(340.dp)
                .clickable(enabled = false, onClick = {})
                .testTag("lobby_shop_dialog"),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Default.ShoppingCart,
                            contentDescription = null,
                            tint = TacticalAmber,
                            modifier = Modifier.size(22.dp),
                        )
                        Column {
                            Text(
                                text = "LOJA DE SKINS E OPERADORES",
                                style = MaterialTheme.typography.titleMedium,
                                color = SandstoneText,
                            )
                            Text(
                                text = "Patente Atual: ${progression.rank.titlePt} • Nível ${progression.level}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MutedSteel,
                            )
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Surface(
                            color = SurfaceElevated,
                            shape = RoundedCornerShape(99.dp),
                            border = BorderStroke(1.dp, TacticalAmber.copy(alpha = 0.55f)),
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Default.MonetizationOn,
                                    contentDescription = "Moedas",
                                    tint = TacticalAmber,
                                    modifier = Modifier.size(16.dp),
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = "${progression.coins} MOEDAS",
                                    style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                                    color = TacticalAmber,
                                )
                            }
                        }

                        IconButton(
                            onClick = onDismiss,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("close_shop_button"),
                        ) {
                            Icon(Icons.Default.Close, contentDescription = "Fechar Loja", tint = SandstoneText)
                        }
                    }
                }

                // Tabs
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    tabs.forEachIndexed { idx, tab ->
                        val selected = activeTab == idx
                        Surface(
                            color = if (selected) TacticalAmber else SurfaceElevated,
                            shape = MaterialTheme.shapes.small,
                            border = BorderStroke(1.dp, if (selected) TacticalAmber else SteelBorder),
                            modifier = Modifier
                                .weight(1f)
                                .minimumInteractiveComponentSize()
                                .clip(MaterialTheme.shapes.small)
                                .clickable { activeTab = idx }
                                .testTag("shop_tab_${tab.name.lowercase()}"),
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(vertical = 8.dp, horizontal = 6.dp),
                            ) {
                                Icon(
                                    imageVector = tab.icon,
                                    contentDescription = null,
                                    tint = if (selected) ObsidianBg else SandstoneText,
                                    modifier = Modifier.size(16.dp),
                                )
                                Spacer(modifier = Modifier.width(5.dp))
                                Text(
                                    text = tab.label,
                                    style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                                    color = if (selected) ObsidianBg else SandstoneText,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }

                // Content Grid
                Box(modifier = Modifier.weight(1f)) {
                    when (tabs[activeTab]) {
                        ShopTab.WEAPONS -> {
                            LazyVerticalGrid(
                                columns = GridCells.Adaptive(minSize = 190.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                                contentPadding = PaddingValues(bottom = 4.dp),
                            ) {
                                items(ProgressionCatalog.SHOP_WEAPON_SKINS, key = { it.id }) { skin ->
                                    val owned = skin.id in progression.unlockedWeaponSkins
                                    val equipped = progression.equippedWeaponSkinId == skin.id
                                    WeaponSkinCard(
                                        skin = skin,
                                        owned = owned,
                                        equipped = equipped,
                                        canAfford = progression.coins >= skin.priceCoins,
                                        rankLocked = false,
                                        rankTitle = null,
                                        onAction = {
                                            if (owned) {
                                                onEquipWeaponSkin(skin.id)
                                            } else {
                                                pendingPurchase = PendingPurchase.Weapon(skin)
                                            }
                                        },
                                    )
                                }
                            }
                        }

                        ShopTab.CHARACTERS -> {
                            Column(
                                modifier = Modifier.fillMaxSize(),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Surface(
                                    color = SurfaceElevated,
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, DefenderCobalt.copy(alpha = 0.45f)),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Column(modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) {
                                        Text(
                                            text = "LOJA PENDENTE • SOMENTE OPERADOR ATUAL",
                                            style = MaterialTheme.typography.labelMedium,
                                            fontWeight = FontWeight.Bold,
                                            color = DefenderCobalt,
                                        )
                                        Text(
                                            text = "Personagens antigos removidos. Apenas o operador atual está ativo nesta versão.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MutedSteel,
                                        )
                                    }
                                }
                                LazyVerticalGrid(
                                    columns = GridCells.Adaptive(minSize = 200.dp),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp),
                                    contentPadding = PaddingValues(bottom = 4.dp),
                                    modifier = Modifier.weight(1f),
                                ) {
                                    items(ProgressionCatalog.CHARACTER_SKINS, key = { it.id }) { charSkin ->
                                        val owned = charSkin.id in progression.unlockedCharSkins
                                        val equipped = progression.equippedCharSkinId == charSkin.id
                                        CharacterSkinCard(
                                            skin = charSkin,
                                            owned = owned,
                                            equipped = equipped,
                                            canAfford = progression.coins >= charSkin.priceCoins,
                                            onAction = {
                                                if (owned) {
                                                    onEquipCharSkin(charSkin.id)
                                                } else {
                                                    pendingPurchase = PendingPurchase.Character(charSkin)
                                                }
                                            },
                                        )
                                    }
                                }
                            }
                        }

                        ShopTab.RANKS -> {
                            LazyVerticalGrid(
                                columns = GridCells.Adaptive(minSize = 200.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                                contentPadding = PaddingValues(bottom = 4.dp),
                            ) {
                                items(ProgressionCatalog.RANK_EXCLUSIVE_SKINS, key = { it.id }) { skin ->
                                    val reqRankIdx = skin.requiredRankIndex ?: 0
                                    val rankTier = ProgressionCatalog.RANKS[reqRankIdx]
                                    val unlocked = progression.rank.index >= reqRankIdx
                                    val equipped = progression.equippedWeaponSkinId == skin.id
                                    WeaponSkinCard(
                                        skin = skin,
                                        owned = unlocked,
                                        equipped = equipped,
                                        canAfford = true,
                                        rankLocked = !unlocked,
                                        rankTitle = "${rankTier.titlePt} (${rankTier.minXp} XP)",
                                        onAction = {
                                            if (unlocked) onEquipWeaponSkin(skin.id)
                                        },
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Confirmation Dialog
        pendingPurchase?.let { pending ->
            PurchaseConfirmationOverlay(
                purchase = pending,
                currentCoins = progression.coins,
                onConfirm = {
                    when (pending) {
                        is PendingPurchase.Weapon -> onBuyWeaponSkin(pending.item.id)
                        is PendingPurchase.Character -> onBuyCharSkin(pending.item.id)
                    }
                    pendingPurchase = null
                },
                onCancel = { pendingPurchase = null },
            )
        }
    }
}

@Composable
private fun WeaponSkinCard(
    skin: WeaponSkinItem,
    owned: Boolean,
    equipped: Boolean,
    canAfford: Boolean,
    rankLocked: Boolean,
    rankTitle: String?,
    onAction: () -> Unit,
) {
    val c1 = skin.hexColor(skin.primaryHex)
    val c2 = skin.hexColor(skin.secondaryHex)
    val c3 = skin.hexColor(skin.accentHex)

    Surface(
        color = if (equipped) TacticalAmber.copy(alpha = 0.14f) else SurfaceElevated,
        shape = MaterialTheme.shapes.medium,
        border = BorderStroke(
            width = if (equipped) 1.5.dp else 1.dp,
            color = when {
                equipped -> TacticalAmber
                owned -> TacticalGreen.copy(alpha = 0.65f)
                else -> SteelBorder
            },
        ),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            // Skin swatch preview bar
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(26.dp)
                    .clip(RoundedCornerShape(6.dp))
                    .background(Brush.horizontalGradient(listOf(c1, c2, c3))),
            ) {
                Text(
                    text = skin.weaponLabel.uppercase(),
                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                    color = Color.White,
                    modifier = Modifier
                        .align(Alignment.CenterStart)
                        .background(Color.Black.copy(alpha = 0.55f), RoundedCornerShape(4.dp))
                        .padding(horizontal = 6.dp, vertical = 2.dp),
                )
            }

            Text(
                text = skin.name,
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                color = SandstoneText,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )

            Text(
                text = rankTitle ?: skin.descPt,
                style = MaterialTheme.typography.bodySmall,
                color = MutedSteel,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.height(32.dp),
            )

            Button(
                onClick = onAction,
                enabled = !rankLocked && (owned || canAfford),
                colors = ButtonDefaults.buttonColors(
                    containerColor = when {
                        equipped -> TacticalGreen
                        owned -> DefenderCobalt
                        canAfford -> TacticalAmber
                        else -> SteelBorder
                    },
                    contentColor = if (owned || equipped) Color.White else ObsidianBg,
                ),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(36.dp),
            ) {
                when {
                    rankLocked -> {
                        Icon(Icons.Default.Lock, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("BLOQUEADO", style = MaterialTheme.typography.labelSmall)
                    }
                    equipped -> {
                        Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("EQUIPADO", style = MaterialTheme.typography.labelSmall)
                    }
                    owned -> {
                        Text("EQUIPAR", style = MaterialTheme.typography.labelSmall)
                    }
                    else -> {
                        Icon(Icons.Default.MonetizationOn, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = if (canAfford) "COMPRAR • ${skin.priceCoins}" else "FALTA • ${skin.priceCoins}",
                            style = MaterialTheme.typography.labelSmall,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun CharacterSkinCard(
    skin: CharacterSkinItem,
    owned: Boolean,
    equipped: Boolean,
    canAfford: Boolean,
    onAction: () -> Unit,
) {
    val vest = skin.hexColor(skin.vestHex)
    val sleeve = skin.hexColor(skin.sleeveHex)
    val accent = skin.hexColor(skin.accentHex)

    Surface(
        color = if (equipped) TacticalAmber.copy(alpha = 0.14f) else SurfaceElevated,
        shape = MaterialTheme.shapes.medium,
        border = BorderStroke(
            width = if (equipped) 1.5.dp else 1.dp,
            color = if (equipped) TacticalAmber else if (owned) TacticalGreen.copy(alpha = 0.6f) else SteelBorder,
        ),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(Brush.linearGradient(listOf(vest, sleeve)))
                        .border(2.dp, accent, CircleShape),
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.img_soldier_face),
                        contentDescription = skin.name,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(34.dp)
                            .clip(CircleShape),
                    )
                }

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = skin.name,
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                        color = SandstoneText,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = skin.descPt,
                        style = MaterialTheme.typography.bodySmall,
                        color = MutedSteel,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }

            Button(
                onClick = onAction,
                enabled = owned || canAfford,
                colors = ButtonDefaults.buttonColors(
                    containerColor = when {
                        equipped -> TacticalGreen
                        owned -> DefenderCobalt
                        canAfford -> TacticalAmber
                        else -> SteelBorder
                    },
                    contentColor = if (owned || equipped) Color.White else ObsidianBg,
                ),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(36.dp),
            ) {
                when {
                    equipped -> Text("EQUIPADO", style = MaterialTheme.typography.labelSmall)
                    owned -> Text("EQUIPAR", style = MaterialTheme.typography.labelSmall)
                    else -> Text(
                        text = if (canAfford) "COMPRAR • ${skin.priceCoins} MOEDAS" else "${skin.priceCoins} MOEDAS",
                        style = MaterialTheme.typography.labelSmall,
                    )
                }
            }
        }
    }
}

@Composable
private fun PurchaseConfirmationOverlay(
    purchase: PendingPurchase,
    currentCoins: Int,
    onConfirm: () -> Unit,
    onCancel: () -> Unit,
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.72f))
            .clickable(enabled = false, onClick = {})
            .padding(20.dp),
    ) {
        Surface(
            color = GunmetalSurface,
            shape = MaterialTheme.shapes.large,
            border = BorderStroke(1.5.dp, TacticalAmber),
            modifier = Modifier
                .widthIn(max = 400.dp)
                .fillMaxWidth()
                .testTag("purchase_confirm_dialog"),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = "CONFIRMAR COMPRA",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = TacticalAmber,
                )

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(24.dp)
                        .clip(RoundedCornerShape(6.dp))
                        .background(
                            Brush.horizontalGradient(
                                listOf(purchase.primaryColor, purchase.secondaryColor, purchase.accentColor)
                            )
                        ),
                )

                Text(
                    text = "Tem certeza que deseja comprar \"${purchase.title}\"?",
                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.SemiBold),
                    color = SandstoneText,
                )
                Text(
                    text = purchase.subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MutedSteel,
                )
                Text(
                    text = "Preço: ${purchase.price} moedas • Saldo após compra: ${(currentCoins - purchase.price).coerceAtLeast(0)} moedas",
                    style = MaterialTheme.typography.labelMedium,
                    color = TacticalAmber,
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = onCancel,
                        border = BorderStroke(1.dp, SteelBorder),
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp),
                    ) {
                        Text("CANCELAR", color = SandstoneText)
                    }
                    Button(
                        onClick = onConfirm,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = TacticalAmber,
                            contentColor = ObsidianBg,
                        ),
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp)
                            .testTag("confirm_buy_button"),
                    ) {
                        Text("COMPRAR", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
