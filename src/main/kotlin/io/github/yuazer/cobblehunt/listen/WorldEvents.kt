package io.github.yuazer.cobblehunt.listen

import com.cobblemon.mod.common.api.drop.ItemDropEntry
import com.cobblemon.mod.common.api.events.CobblemonEvents as Events
import com.cobblemon.mod.common.entity.fishing.PokeRodFishingBobberEntity
import com.cobblemon.mod.common.entity.pokemon.PokemonEntity
import io.github.yuazer.cobblehunt.enums.TaskEvent
import io.github.yuazer.cobblehunt.utils.EventVariables
import io.github.yuazer.cobblehunt.utils.NONE
import io.github.yuazer.cobblehunt.utils.itemId
import net.minecraft.core.BlockPos
import net.minecraft.server.level.ServerPlayer
import net.minecraft.world.item.ItemStack

internal fun CobbleEventsHandler.registerWorldEvents() {
    watch(Events.APRICORN_HARVESTED) { e ->
        progress(TaskEvent.APRICORN_HARVEST, e.player.uuid) {
            putBlock(e.pos)
            put("%apricorn_color%", e.apricorn.name.lowercase())
            put("%apricorn_id%", e.apricorn.item().itemId())
        }
    }
    watch(Events.BERRY_HARVEST) { e ->
        progress(TaskEvent.BERRY_HARVEST, e.player.uuid) {
            putBlock(e.pos)
            put("%berry_id%", e.berry.identifier.toString())
            put("%berry_name%", e.berry.identifier.path)
            put("%harvest_amount%", e.drops.sumOf { it.count })
            put("%harvest_items%", e.drops.map { it.itemId() }.distinct().sorted().joinToString(","))
        }
    }
    watch(Events.POKEROD_CAST_POST) { e ->
        val player = e.bobber.owner as? ServerPlayer ?: return@watch
        progress(TaskEvent.FISHING_CAST, player.uuid) { putFishing(e.bobber, e.rod, e.bait) }
    }
    watch(Events.POKEROD_REEL) { e ->
        val player = e.player as? ServerPlayer ?: return@watch
        progress(TaskEvent.FISHING_REEL, player.uuid) {
            putFishing(player.fishing as? PokeRodFishingBobberEntity, e.rod)
        }
    }
    watch(Events.BOBBER_SPAWN_POKEMON_POST) { e ->
        val player = e.bobber.owner as? ServerPlayer ?: return@watch
        progress(TaskEvent.FISHING_SPAWN, player.uuid, e.pokemon.pokemon) {
            putFishing(e.bobber, e.bobber.rodStack, e.bait)
            put("%fishing_bucket%", e.spawnAction.bucket)
            put("%fishing_spawn_id%", e.spawnAction.detail.id)
        }
    }
    watch(Events.LEFTOVERS_CREATED) { e ->
        progress(TaskEvent.LEFTOVERS_CREATED, e.playerEntity.uuid) {
            put("%leftovers_id%", e.leftovers.itemId())
            put("%leftovers_amount%", e.leftovers.count)
        }
    }
    watch(Events.LOOT_DROPPED) { e ->
        if (e.drops.isEmpty()) return@watch
        val pokemon = (e.entity as? PokemonEntity)?.pokemon
        progress(TaskEvent.LOOT_DROP, e.player?.uuid, pokemon) {
            put("%loot_from_pokemon%", pokemon != null)
            put("%loot_entries%", e.drops.size)
            val items = e.drops.filterIsInstance<ItemDropEntry>().map { it.item.toString() }
            put("%loot_items%", items.distinct().sorted().joinToString(","))
        }
    }
    watch(Events.RENAME_PC_BOX_EVENT_POST) { e ->
        progress(TaskEvent.PC_RENAME, e.player.uuid) {
            put("%box_number%", e.box.boxNumber + 1)
            put("%box_name%", e.name)
        }
    }
    watch(Events.CHANGE_PC_BOX_WALLPAPER_EVENT_POST) { e ->
        progress(TaskEvent.PC_WALLPAPER, e.player.uuid) {
            put("%box_number%", e.box.boxNumber + 1)
            put("%wallpaper_id%", e.wallpaper.toString())
            put("%alt_wallpaper_id%", e.altWallpaper?.toString() ?: NONE)
        }
    }
    watch(Events.WALLPAPER_UNLOCKED_EVENT) { e ->
        // PCStore publishes before checking its set, even on repeated unlock attempts.
        if (e.wallpaper.id in e.pc.unlockedWallpapers) return@watch
        progress(TaskEvent.WALLPAPER_UNLOCK, e.player?.uuid) {
            put("%wallpaper_id%", e.wallpaper.id.toString())
        }
    }
    watch(Events.HABITAT_SETTINGS_SAVED_POST) { e ->
        progress(TaskEvent.HABITAT_SETTINGS, e.player.uuid) {
            putBlock(e.blockPos)
            val settings = e.settings
            put("%habitat_pool%", settings.pool.id.toString())
            put("%habitat_mimic%", settings.mimicId.toString())
            put("%habitat_min_level%", settings.levelRange.first)
            put("%habitat_max_level%", settings.levelRange.last)
            put("%habitat_activated%", settings.isActivatedSpawning)
            put("%habitat_trigger%", settings.activatedSettings?.trigger?.name?.lowercase() ?: NONE)
            put("%habitat_phase%", settings.phaseOrder.name.lowercase())
        }
    }
}

private fun EventVariables.putBlock(pos: BlockPos) {
    put("%block_x%", pos.x)
    put("%block_y%", pos.y)
    put("%block_z%", pos.z)
}

private fun EventVariables.putFishing(
    bobber: PokeRodFishingBobberEntity?,
    rod: ItemStack?,
    bait: ItemStack? = bobber?.bobberBait
) {
    put("%rod_id%", rod?.itemId() ?: NONE)
    put("%bait_id%", bait?.itemId() ?: NONE)
    put("%fishing_lure%", bobber?.lureLevel ?: 0)
    put("%fishing_luck%", bobber?.luckOfTheSeaLevel ?: 0)
}
