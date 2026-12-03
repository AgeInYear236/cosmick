import { BaseStation } from '../entities/BaseStation';
import { OrbitSlot } from '../entities/Orbit';
import { Tower } from '../entities/Tower';
import { TowerType, EnemyType } from '../types';
import { TOWER_CONFIGS, ENEMY_NAMES } from '../config/towers';
import { sound } from '../audio';

export interface UIEventListeners {
  onStartGame: () => void;
  onReturnToMenu: () => void;
  onBuildTower: (slot: OrbitSlot, type: TowerType) => void;
  onUpgradeTower: (tower: Tower) => void;
  onChangeTowerType: (tower: Tower, newType: TowerType) => void;
  onRepairTower: (tower: Tower) => void;
  onSellTower: (tower: Tower) => void;
  onUpgradeStation: (upgradeId: string) => void;
  onStartWave: () => void;
  onSetGameSpeed: (speed: number) => void;
  onRestart: () => void;
}

export class GameUI {
  private container: HTMLElement;
  private listeners: UIEventListeners;

  // Selected state
  private selectedSlot: OrbitSlot | null = null;
  private isStationModalOpen: boolean = false;
  private gameSpeed: number = 1;

  constructor(root: HTMLElement, listeners: UIEventListeners) {
    this.container = root;
    this.listeners = listeners;
    this.createDom();
    this.attachEvents();
  }

  private createDom() {
    this.container.innerHTML = `
      <div id="game-hud">
        <!-- Top Info Header -->
        <div class="hud-panel hud-top">
          <div class="hud-stat station-health-stat">
            <span class="stat-icon">🛡️</span>
            <div class="health-bars-container">
              <div class="stat-text-row">
                <span class="label">СТАНЦИЯ:</span>
                <span id="stat-station-hp" class="val">1000/1000</span>
                <span class="sub-label">ЩИТ:</span>
                <span id="stat-station-shield" class="val-shield">400/400</span>
              </div>
              <div class="progress-bar-track">
                <div id="hp-bar-fill" class="progress-fill hp-fill" style="width: 100%;"></div>
                <div id="shield-bar-fill" class="progress-fill shield-fill" style="width: 100%;"></div>
              </div>
            </div>
          </div>

          <div class="hud-stat gold-stat">
            <span class="gold-icon">◈</span>
            <span id="stat-gold" class="gold-value">300</span>
          </div>

          <div class="hud-stat score-stat">
            <span class="stat-icon">★</span>
            <span id="stat-score" class="val">0</span>
          </div>

          <div class="hud-stat wave-stat">
            <div class="wave-info">
              <span id="stat-wave" class="wave-num">Волна 1</span>
              <span id="stat-wave-enemies" class="wave-enemies">Ожидание...</span>
            </div>
            <button id="btn-next-wave" class="btn btn-action">СЛЕД. ВОЛНА ⏩</button>
          </div>

          <div class="hud-controls">
            <button id="btn-mute" class="btn btn-control" title="Звук">🔊</button>
            <button id="btn-open-towers" class="btn btn-control" title="Список башен">🛡 Башни</button>
            <button id="btn-open-enemies" class="btn btn-control" title="Список врагов">👾 Враги</button>
            <button id="btn-open-station" class="btn btn-primary">⚙ БАЗА</button>
          </div>
        </div>

        <!-- Bottom-Left Speed Controls -->
        <div class="hud-panel hud-speed-bottom">
          <button id="btn-pause" class="btn btn-control" title="Пауза [Space]">⏸</button>
          <button id="btn-speed-1x" class="btn btn-control active" title="Скорость 1x">1x</button>
          <button id="btn-speed-2x" class="btn btn-control" title="Скорость 2x">2x</button>
          <button id="btn-speed-5x" class="btn btn-control" title="Скорость 5x">5x</button>
        </div>

        <!-- Bottom Action Panels (Popups) -->
        <div id="panel-build" class="hud-modal hidden">
          <div class="modal-header">
            <h3>ПОСТРОЙКА БАШНИ НА ОРБИТЕ <span id="build-orbit-idx">1</span></h3>
            <button class="btn-close" id="btn-close-build">✕</button>
          </div>
          <div class="modal-body tower-options-grid" id="tower-options-list">
            <!-- Dynamic tower cards -->
          </div>
        </div>

        <div id="panel-tower" class="hud-modal hidden">
          <div class="modal-header">
            <h3 id="tower-detail-name">Импульсный Лазер</h3>
            <span id="tower-detail-level" class="badge">Ур. 1</span>
            <button class="btn-close" id="btn-close-tower">✕</button>
          </div>
          <div class="modal-body">
            <p id="tower-detail-desc" class="desc-text"></p>
            <div class="stats-grid">
              <div>Урон: <b id="tower-stat-dmg">22</b></div>
              <div>Скорость: <b id="tower-stat-rate">4.2/с</b></div>
              <div>Дистанция: <b id="tower-stat-range">200</b></div>
              <div>Дуга атаки: <b id="tower-stat-arc">95°</b></div>
              <div>Цель: <b id="tower-stat-target" class="highlight-target">Рой</b></div>
              <div>Убито: <b id="tower-stat-kills">0</b></div>
              <div>Выстрелов: <b id="tower-stat-shots">0</b></div>
              <div>Сумм. урон: <b id="tower-stat-total-dmg">0</b></div>
            </div>
            <div class="tower-actions">
              <button id="btn-upgrade-tower" class="btn btn-primary">УЛУЧШИТЬ (150 ◈)</button>
              <button id="btn-repair-tower" class="btn btn-action hidden">РЕМОНТ</button>
              <button id="btn-evolve-tower" class="btn btn-action">СМЕНИТЬ ТИП</button>
              <button id="btn-sell-tower" class="btn btn-danger">УНИЧТОЖИТЬ (+70 ◈)</button>
            </div>
          </div>
        </div>

        <!-- Station Upgrades Modal -->
        <div id="modal-station" class="hud-modal-large hidden">
          <div class="modal-header">
            <h2>МОДЕРНИЗАЦИЯ КОСМИЧЕСКОЙ СТАНЦИИ</h2>
            <button class="btn-close" id="btn-close-station">✕</button>
          </div>
          <div class="modal-body upgrades-list" id="station-upgrades-list">
            <!-- Dynamic station upgrades -->
          </div>
        </div>

        <!-- Towers & Enemies Encyclopedia Modals -->
      <div id="modal-towers" class="modal-overlay cyber-modal hidden">
        <div class="modal-card" style="width: 90%; max-width: 800px; max-height: 85vh; overflow-y: auto;">
          <div class="modal-header">
            <h2>🛡 СПИСОК БАШЕН (8)</h2>
            <button id="btn-close-towers" class="btn-close">✕</button>
          </div>
          <div id="towers-guide-body" class="modal-body" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 10px;"></div>
        </div>
      </div>

      <div id="modal-enemies" class="modal-overlay cyber-modal hidden">
        <div class="modal-card" style="width: 90%; max-width: 740px; max-height: 85vh; overflow-y: auto;">
          <div class="modal-header">
            <h2>👾 СПИСОК ВРАГОВ</h2>
            <button id="btn-close-enemies" class="btn-close">✕</button>
          </div>
          <div id="enemies-guide-body" class="modal-body" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 10px;"></div>
        </div>
      </div>

      <!-- Main Menu Overlay -->
      <div id="main-menu" class="cyber-modal" style="z-index: 10000; background: #030612;">
        <canvas id="menu-bg-canvas" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none;"></canvas>
        <div class="modal-card" style="position: relative; z-index: 1; width: 90%; max-width: 400px; text-align: center; padding: 28px 24px;">
          <h1 class="cosmick-title" style="margin: 0 0 8px 0; font-size: 34px; letter-spacing: 4px; color: #00f0ff; text-shadow: 0 0 18px rgba(0,240,255,0.75), 0 0 36px rgba(204,51,255,0.4);">COSMICK</h1>
          <p style="margin: 0 0 22px 0; font-size: 13px; color: #94a3b8;">Орбитальная оборона станции</p>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            <button id="btn-menu-play" class="btn btn-action btn-large">▶ ИГРАТЬ</button>
            <button id="btn-menu-settings" class="btn btn-primary btn-large">⚙ НАСТРОЙКИ</button>
            <button id="btn-menu-records" class="btn btn-control btn-large">🏆 РЕКОРДЫ</button>
            <button id="btn-menu-exit" class="btn btn-danger btn-large">🚪 ВЫХОД</button>
          </div>
        </div>
      </div>

      <!-- Settings Modal -->
      <div id="modal-settings" class="modal-overlay cyber-modal hidden" style="z-index: 10001;">
        <div class="modal-card" style="width: 90%; max-width: 380px;">
          <div class="modal-header">
            <h2>⚙ НАСТРОЙКИ</h2>
            <button id="btn-close-settings" class="btn-close">✕</button>
          </div>
          <div class="modal-body" style="padding: 16px;">
            <label style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px;">
              <span>Громкость звука</span>
              <b id="settings-vol-label">70%</b>
            </label>
            <input id="settings-volume" type="range" min="0" max="100" value="70" style="width: 100%;" />
          </div>
        </div>
      </div>

      <!-- Records Modal -->
      <div id="modal-records" class="modal-overlay cyber-modal hidden" style="z-index: 10001;">
        <div class="modal-card" style="width: 90%; max-width: 520px; max-height: 80vh; overflow-y: auto;">
          <div class="modal-header">
            <h2>🏆 РЕКОРДЫ</h2>
            <button id="btn-close-records" class="btn-close">✕</button>
          </div>
          <div id="records-body" class="modal-body" style="padding: 14px;"></div>
        </div>
      </div>

      <!-- Game Over Modal -->
        <div id="modal-gameover" class="hud-modal-center hidden">
          <h2>СТАНЦИЯ УНИЧТОЖЕНА!</h2>
          <p>Вражеские корабли прорвали орбитальную оборону.</p>
          <div class="gameover-stats">
            <div>Отражено волн: <b id="go-stat-waves">0</b></div>
            <div>Уничтожено врагов: <b id="go-stat-kills">0</b></div>
            <div>Нанесено урона: <b id="go-stat-damage">0</b></div>
          </div>
          <div style="display: flex; gap: 10px; justify-content: center;">
            <button id="btn-restart" class="btn btn-action btn-large">НАЧАТЬ ЗАНОВО</button>
            <button id="btn-gameover-menu" class="btn btn-control btn-large">В МЕНЮ</button>
          </div>
        </div>
      </div>
    `;
  }

  private attachEvents() {
    // Next wave button
    document.getElementById('btn-next-wave')?.addEventListener('click', () => {
      this.listeners.onStartWave();
    });

    // Speed buttons
    document.getElementById('btn-pause')?.addEventListener('click', () => {
      this.togglePause();
    });
    document.getElementById('btn-speed-1x')?.addEventListener('click', () => {
      this.setSpeed(1);
    });
    document.getElementById('btn-speed-2x')?.addEventListener('click', () => {
      this.setSpeed(2);
    });
    document.getElementById('btn-speed-5x')?.addEventListener('click', () => {
      this.setSpeed(5);
    });

    // Mute button
    const muteBtn = document.getElementById('btn-mute');
    muteBtn?.addEventListener('click', () => {
      const isMuted = sound.toggleMute();
      muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    // Station Upgrades modal toggle
    document.getElementById('btn-open-station')?.addEventListener('click', () => {
      this.openStationModal();
    });
    document.getElementById('btn-close-station')?.addEventListener('click', () => {
      this.closeStationModal();
    });

    // Close buttons
    document.getElementById('btn-close-build')?.addEventListener('click', () => {
      this.closeBuildPanel();
    });
    document.getElementById('btn-close-tower')?.addEventListener('click', () => {
      this.closeTowerPanel();
    });

    // Restart button
    // Main Menu & Settings & Records
    this.initMenuBackground();
    document.getElementById('btn-menu-play')?.addEventListener('click', () => {
      document.getElementById('main-menu')?.classList.add('hidden');
      this.listeners.onStartGame();
    });
    document.getElementById('btn-menu-settings')?.addEventListener('click', () => {
      document.getElementById('modal-settings')?.classList.remove('hidden');
    });
    document.getElementById('btn-close-settings')?.addEventListener('click', () => {
      document.getElementById('modal-settings')?.classList.add('hidden');
    });
    const volSlider = document.getElementById('settings-volume') as HTMLInputElement | null;
    const volLabel = document.getElementById('settings-vol-label');
    volSlider?.addEventListener('input', () => {
      const val = Number(volSlider.value);
      sound.setVolume(val / 100);
      if (volLabel) volLabel.textContent = `${val}%`;
    });
    document.getElementById('btn-menu-records')?.addEventListener('click', () => {
      this.openRecordsModal();
    });
    document.getElementById('btn-menu-exit')?.addEventListener('click', () => {
      window.close();
    });
    document.getElementById('btn-close-records')?.addEventListener('click', () => {
      document.getElementById('modal-records')?.classList.add('hidden');
    });

    // Encyclopedia modals
    document.getElementById('btn-open-towers')?.addEventListener('click', () => {
      this.openTowersModal();
    });
    document.getElementById('btn-close-towers')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeAllModals();
    });
    document.getElementById('modal-towers')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.closeAllModals();
    });
    document.getElementById('btn-open-enemies')?.addEventListener('click', () => {
      this.openEnemiesModal();
    });
    document.getElementById('btn-close-enemies')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeAllModals();
    });
    document.getElementById('modal-enemies')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.closeAllModals();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeAllModals();
      }
    });

    document.getElementById('btn-restart')?.addEventListener('click', () => {
      this.hideGameOver();
      this.listeners.onRestart();
    });

    document.getElementById('btn-gameover-menu')?.addEventListener('click', () => {
      this.hideGameOver();
      document.getElementById('main-menu')?.classList.remove('hidden');
      this.listeners.onReturnToMenu();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        const order = [0, 1, 2, 5];
        const idx = order.indexOf(this.gameSpeed);
        const nextSpeed = order[(idx + 1) % order.length];
        this.setSpeed(nextSpeed);
      } else if (e.code === 'Digit1') {
        this.setSpeed(1);
      } else if (e.code === 'Digit2') {
        this.setSpeed(2);
      } else if (e.code === 'Escape') {
        this.closeAllModals();
      }
    });
  }

  private togglePause() {
    if (this.gameSpeed === 0) {
      this.setSpeed(1);
    } else {
      this.setSpeed(0);
    }
  }

  private setSpeed(speed: number) {
    this.gameSpeed = speed;
    this.listeners.onSetGameSpeed(speed);

    const btnPause = document.getElementById('btn-pause');
    const btn1 = document.getElementById('btn-speed-1x');
    const btn2 = document.getElementById('btn-speed-2x');
    const btn5 = document.getElementById('btn-speed-5x');

    btnPause?.classList.toggle('active', speed === 0);
    btn1?.classList.toggle('active', speed === 1);
    btn2?.classList.toggle('active', speed === 2);
    btn5?.classList.toggle('active', speed === 5);
  }

  public openBuildPanel(slot: OrbitSlot, playerGold: number) {
    this.selectedSlot = slot;
    this.closeTowerPanel();
    this.closeStationModal();

    const panel = document.getElementById('panel-build');
    const orbitIdxSpan = document.getElementById('build-orbit-idx');
    const list = document.getElementById('tower-options-list');
    if (!panel || !list) return;

    if (orbitIdxSpan) orbitIdxSpan.textContent = `${slot.orbitIndex + 1}`;

    const towers = [
      TOWER_CONFIGS[TowerType.PULSE_LASER],
      TOWER_CONFIGS[TowerType.ION_CANNON],
      TOWER_CONFIGS[TowerType.RAILGUN],
      TOWER_CONFIGS[TowerType.PLASMA_BATTERY]
    ];

    list.innerHTML = towers.map((t) => {
      const canAfford = playerGold >= t.baseCost;
      const counterInfo = ENEMY_NAMES[t.counterType];
      return `
        <div class="tower-card ${canAfford ? '' : 'disabled'}" data-type="${t.type}">
          <div class="tower-card-header">
            <span class="tower-icon">${t.icon}</span>
            <div class="tower-title">
              <h4>${t.name}</h4>
              <span class="target-badge" style="border-color: #${t.color.toString(16).padStart(6, '0')};">
                Эффективен: ${counterInfo.name}
              </span>
            </div>
          </div>
          <p class="tower-desc">${t.description}</p>
          <div class="tower-stats-mini">
            <span>⚔ Урон: ${t.baseDamage}</span>
            <span>⚡ Скорость: ${t.baseFireRate}/с</span>
            <span>📏 Дистанция: ${t.baseRange}</span>
            <span>📐 Дуга атаки: ${t.baseArcDegrees}°</span>
          </div>
          <button class="btn btn-primary btn-build ${canAfford ? '' : 'disabled'}" data-type="${t.type}">
            ПОСТРОИТЬ (${t.baseCost} ◈)
          </button>
        </div>
      `;
    }).join('');

    // Attach click events to build buttons
    list.querySelectorAll('.btn-build').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const type = (e.currentTarget as HTMLElement).getAttribute('data-type') as TowerType;
        if (type && this.selectedSlot) {
          this.listeners.onBuildTower(this.selectedSlot, type);
          this.closeBuildPanel();
        }
      });
    });

    panel.classList.remove('hidden');
  }

  public openTowerPanel(tower: Tower, playerGold: number, canEvolve: boolean = false) {
    this.closeBuildPanel();
    this.closeStationModal();

    const panel = document.getElementById('panel-tower');
    if (!panel) return;

    const tName = document.getElementById('tower-detail-name');
    const tLevel = document.getElementById('tower-detail-level');
    const tDesc = document.getElementById('tower-detail-desc');
    const tDmg = document.getElementById('tower-stat-dmg');
    const tRate = document.getElementById('tower-stat-rate');
    const tRange = document.getElementById('tower-stat-range');
    const tArc = document.getElementById('tower-stat-arc');
    const tTarget = document.getElementById('tower-stat-target');
    const tKills = document.getElementById('tower-stat-kills');
    const tShots = document.getElementById('tower-stat-shots');
    const tTotalDmg = document.getElementById('tower-stat-total-dmg');
    const btnUpgrade = document.getElementById('btn-upgrade-tower') as HTMLButtonElement | null;
    const btnRepair = document.getElementById('btn-repair-tower') as HTMLButtonElement | null;
    const btnEvolve = document.getElementById('btn-evolve-tower') as HTMLButtonElement | null;
    const btnSell = document.getElementById('btn-sell-tower') as HTMLButtonElement | null;

    if (tName) tName.textContent = tower.config.name;
    if (tLevel) tLevel.textContent = `Ур. ${tower.level} / 5`;
    if (tDesc) tDesc.textContent = tower.config.description;
    if (tDmg) tDmg.textContent = `${tower.damage}`;
    if (tRate) tRate.textContent = `${tower.fireRate.toFixed(1)}/с`;
    if (tRange) tRange.textContent = `${tower.range}`;
    const arcDeg = Math.round((tower.arcAngleRad * 180) / Math.PI);
    if (tArc) tArc.textContent = `${arcDeg}°`;
    if (tTarget) tTarget.textContent = ENEMY_NAMES[tower.config.counterType].name;
    if (tKills) tKills.textContent = `${tower.kills}`;
    if (tShots) tShots.textContent = `${tower.shotsFired}`;
    if (tTotalDmg) tTotalDmg.textContent = `${tower.totalDamageDealt}`;

    if (btnUpgrade) {
      if (tower.level >= 5) {
        btnUpgrade.textContent = 'МАКС. УРОВЕНЬ';
        btnUpgrade.disabled = true;
      } else {
        const cost = tower.upgradeCost;
        btnUpgrade.textContent = `УЛУЧШИТЬ (${cost} ◈)`;
        btnUpgrade.disabled = playerGold < cost;
        btnUpgrade.onclick = () => {
          this.listeners.onUpgradeTower(tower);
          this.openTowerPanel(tower, playerGold - cost, canEvolve);
        };
      }
    }

    if (btnEvolve) {
      const pairMap: Record<TowerType, TowerType> = {
        [TowerType.PULSE_LASER]: TowerType.GATLING_TURRET,
        [TowerType.GATLING_TURRET]: TowerType.PULSE_LASER,
        [TowerType.ION_CANNON]: TowerType.GRAVITON_MORTAR,
        [TowerType.GRAVITON_MORTAR]: TowerType.ION_CANNON,
        [TowerType.PLASMA_BATTERY]: TowerType.TESLA_COIL,
        [TowerType.TESLA_COIL]: TowerType.PLASMA_BATTERY,
        [TowerType.RAILGUN]: TowerType.ANTIMATTER_LANCE,
        [TowerType.ANTIMATTER_LANCE]: TowerType.RAILGUN
      };
      const altType = pairMap[tower.config.type];
      const altConfig = TOWER_CONFIGS[altType];
      const switchCost = 50;
      if (!canEvolve) {
        btnEvolve.textContent = 'СМЕНА ТИПА (НУЖЕН ПРОТОКОЛ ЭВОЛЮЦИИ В БАЗЕ)';
        btnEvolve.disabled = true;
      } else {
        btnEvolve.textContent = `СМЕНИТЬ: ${altConfig.icon} ${altConfig.name} (${switchCost} ◈)`;
        btnEvolve.disabled = playerGold < switchCost;
        btnEvolve.onclick = () => {
          this.listeners.onChangeTowerType(tower, altType);
          this.openTowerPanel(tower, playerGold - switchCost, canEvolve);
        };
      }
    }

    if (btnRepair) {
      if (tower.isRepairing) {
        btnRepair.classList.remove('hidden');
        btnRepair.textContent = `РЕМОНТ... (${tower.repairTimer.toFixed(1)}с)`;
        btnRepair.disabled = true;
      } else if (tower.isBroken) {
        btnRepair.classList.remove('hidden');
        const rCost = tower.repairCost;
        btnRepair.textContent = `РЕМОНТ (${rCost} ◈, ${tower.repairDuration}с)`;
        btnRepair.disabled = playerGold < rCost;
        btnRepair.onclick = () => {
          this.listeners.onRepairTower(tower);
          this.openTowerPanel(tower, playerGold - rCost, canEvolve);
        };
      } else {
        btnRepair.classList.add('hidden');
      }
    }

    if (btnSell) {
      btnSell.textContent = `УНИЧТОЖИТЬ (+${tower.sellRefund} ◈)`;
      btnSell.onclick = () => {
        this.listeners.onSellTower(tower);
        this.closeTowerPanel();
      };
    }

    panel.classList.remove('hidden');
  }

  public openStationModal(station?: BaseStation, playerGold: number = 0) {
    this.closeBuildPanel();
    this.closeTowerPanel();
    this.isStationModalOpen = true;

    const modal = document.getElementById('modal-station');
    const list = document.getElementById('station-upgrades-list');
    if (!modal || !list || !station) {
      modal?.classList.remove('hidden');
      return;
    }

    list.innerHTML = Object.values(station.upgrades).map((up) => {
      const isMax = up.level >= up.maxLevel;
      const cost = station.getUpgradeCost(up.id);
      const canAfford = playerGold >= cost && !isMax;

      return `
        <div class="upgrade-row ${isMax ? 'maxed' : ''}">
          <div class="upgrade-info">
            <div class="upgrade-name-row">
              <h4>${up.name}</h4>
              <span class="badge ${isMax ? 'badge-max' : ''}">Ур. ${up.level}/${up.maxLevel}</span>
            </div>
            <p class="upgrade-desc">${up.description}</p>
            <div class="upgrade-bonus">Бонус след. ур: <b>${up.statBonus}</b></div>
          </div>
          <div class="upgrade-action">
            <button class="btn btn-primary btn-station-up ${canAfford ? '' : 'disabled'}" 
                    data-id="${up.id}" ${isMax || !canAfford ? 'disabled' : ''}>
              ${isMax ? 'МАКСИМУМ' : `УЛУЧШИТЬ (${cost} ◈)`}
            </button>
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.btn-station-up').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).getAttribute('data-id');
        if (id) {
          this.listeners.onUpgradeStation(id);
          this.openStationModal(station, playerGold - station.getUpgradeCost(id));
        }
      });
    });

    modal.classList.remove('hidden');
  }

  public closeStationModal() {
    this.isStationModalOpen = false;
    document.getElementById('modal-station')?.classList.add('hidden');
  }

  public closeBuildPanel() {
    this.selectedSlot = null;
    document.getElementById('panel-build')?.classList.add('hidden');
  }

  public closeTowerPanel() {
    document.getElementById('panel-tower')?.classList.add('hidden');
  }

  public closeAllModals() {
    this.closeBuildPanel();
    this.closeTowerPanel();
    this.closeStationModal();
    document.getElementById('modal-towers')?.classList.add('hidden');
    document.getElementById('modal-enemies')?.classList.add('hidden');
  }

  public updateHud(
    station: BaseStation,
    gold: number,
    waveNumber: number,
    enemiesRemaining: number,
    isWaveBreak: boolean,
    waveBreakTimer: number,
    nextWavePreview: string = '',
    score: number = 0
  ) {
    // Station HP & Shield
    const hpElem = document.getElementById('stat-station-hp');
    const shieldElem = document.getElementById('stat-station-shield');
    const hpFill = document.getElementById('hp-bar-fill');
    const shieldFill = document.getElementById('shield-bar-fill');

    if (hpElem) hpElem.textContent = `${Math.ceil(station.hp)}/${station.maxHp}`;
    if (shieldElem) shieldElem.textContent = `${Math.ceil(station.shield)}/${station.maxShield}`;

    if (hpFill) {
      const hpPct = Math.max(0, Math.min(100, (station.hp / station.maxHp) * 100));
      hpFill.style.width = `${hpPct}%`;
    }
    if (shieldFill) {
      const shPct = Math.max(0, Math.min(100, (station.shield / station.maxShield) * 100));
      shieldFill.style.width = `${shPct}%`;
    }

    // Gold
    const goldElem = document.getElementById('stat-gold');
    if (goldElem) goldElem.textContent = `${gold}`;

    // Score
    const scoreElem = document.getElementById('stat-score');
    if (scoreElem) scoreElem.textContent = `${score}`;

    // Wave status
    const waveElem = document.getElementById('stat-wave');
    const enemiesElem = document.getElementById('stat-wave-enemies');
    const btnNext = document.getElementById('btn-next-wave') as HTMLButtonElement | null;

    if (waveElem) {
      const isBoss = waveNumber > 0 && waveNumber % 5 === 0;
      waveElem.textContent = `Волна ${waveNumber || 1}${isBoss ? ' ⚠️ БОСС' : ''}`;
    }

    if (enemiesElem && btnNext) {
      if (isWaveBreak) {
        const preview = nextWavePreview ? `: ${nextWavePreview}` : '';
        enemiesElem.textContent = `Через ${Math.ceil(waveBreakTimer)}с${preview}`;
        btnNext.textContent = `СТАРТ ВОЛНЫ (+${Math.max(10, Math.round(waveBreakTimer * 4))}◈)`;
        btnNext.classList.remove('disabled');
      } else {
        enemiesElem.textContent = `Врагов: ${enemiesRemaining}`;
        btnNext.textContent = `АТАКА...`;
        btnNext.classList.add('disabled');
      }
    }
  }

  private openTowersModal() {
    this.closeAllModals();
    const modal = document.getElementById('modal-towers');
    const body = document.getElementById('towers-guide-body');
    if (!modal || !body) return;

    const enemyOrder = [EnemyType.SWARM, EnemyType.SHIELDED, EnemyType.ARMORED, EnemyType.STEALTH];
    body.innerHTML = Object.values(TOWER_CONFIGS).map((cfg) => {
      const dps = Math.round(cfg.baseDamage * cfg.baseFireRate * (cfg.maxTargets || 1));
      const mults = enemyOrder.map((et) => {
        const pct = Math.round((cfg.damageMultipliers[et] ?? 0) * 100);
        const color = pct >= 150 ? '#00ff99' : pct >= 100 ? '#ffffff' : pct >= 50 ? '#ffaa00' : pct > 0 ? '#ff6644' : '#ff2244';
        const eName = ENEMY_NAMES[et].name;
        return `<div style="display:flex;justify-content:space-between;font-size:12px;"><span>${eName}</span><b style="color:${color}">${pct}%</b></div>`;
      }).join('');

      return `
        <div class="cyber-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <strong style="font-size:14px;">${cfg.icon} ${cfg.name}</strong>
            <span style="color:#ffd700;font-weight:bold;">${cfg.baseCost}◈</span>
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">${cfg.description}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-bottom:6px;">
            Урон: <b>${cfg.baseDamage}</b> | Скорость: <b>${cfg.baseFireRate}/с</b> | DPS: <b>${dps}</b> | Дальн: <b>${cfg.baseRange}</b> | Сектор: <b>${cfg.baseArcDegrees}°</b>
          </div>
          <div style="border-top:1px solid rgba(255,255,255,0.1);padding-top:5px;">
            ${mults}
          </div>
        </div>
      `;
    }).join('');

    modal.classList.remove('hidden');
  }

  private openEnemiesModal() {
    this.closeAllModals();
    const modal = document.getElementById('modal-enemies');
    const body = document.getElementById('enemies-guide-body');
    if (!modal || !body) return;

    const enemyStats: Record<EnemyType, { hp: string; speed: number; dmg: number; gold: number; desc: string }> = {
      [EnemyType.SWARM]: { hp: '50', speed: 80, dmg: 15, gold: 12, desc: 'Быстрые и многочисленные дроны.' },
      [EnemyType.SHIELDED]: { hp: '110 + 66 щит', speed: 55, dmg: 75, gold: 24, desc: 'Энергетический щит (+60% от HP).' },
      [EnemyType.ARMORED]: { hp: '340 (Босс: 1200)', speed: 42, dmg: 120, gold: 45, desc: 'Тяжёлая броня, высокая живучесть.' },
      [EnemyType.STEALTH]: { hp: '110', speed: 68, dmg: 60, gold: 28, desc: 'Маневренные фрегаты со стелс-полем.' },
      [EnemyType.SABOTEUR]: { hp: '28', speed: 95, dmg: 0, gold: 6, desc: 'Атакуют башни. 5 попаданий ломают башню. 100% урон от всех башен.' }
    };

    body.innerHTML = (Object.keys(enemyStats) as EnemyType[]).map((et) => {
      const info = ENEMY_NAMES[et];
      const st = enemyStats[et];
      const counters = Object.values(TOWER_CONFIGS)
        .filter((t) => (t.damageMultipliers[et] ?? 0) >= 1.5)
        .map((t) => `${t.icon} ${t.name}`)
        .join(', ');

      return `
        <div class="cyber-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <strong style="font-size:14px;">${info.name}</strong>
            <span style="color:#ffd700;font-weight:bold;">+${st.gold}◈</span>
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">${st.desc}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-bottom:6px;">
            Баз. HP: <b>${st.hp}</b> | Скор: <b>${st.speed}</b> | Урон базе: <b>${st.dmg}</b>
          </div>
          <div style="font-size:12px;color:#00ff99;border-top:1px solid rgba(255,255,255,0.1);padding-top:5px;">
            150% урон: <b>${counters}</b>
          </div>
        </div>
      `;
    }).join('');

    modal.classList.remove('hidden');
  }

  private initMenuBackground() {
    const menu = document.getElementById('main-menu');
    const canvas = document.getElementById('menu-bg-canvas') as HTMLCanvasElement | null;
    if (!menu || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.8 + 0.4,
      speed: Math.random() * 0.25 + 0.08,
      phase: Math.random() * Math.PI * 2
    }));

    const trail: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }> = [];
    let mouseX = canvas.width / 2;
    let mouseY = canvas.height / 2;

    menu.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      for (let i = 0; i < 2; i++) {
        trail.push({
          x: mouseX + (Math.random() - 0.5) * 10,
          y: mouseY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          life: 1,
          color: Math.random() < 0.5 ? '#00f0ff' : '#cc33ff'
        });
      }
    });

    const animate = () => {
      if (!menu.classList.contains('hidden')) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const grad = ctx.createRadialGradient(mouseX, mouseY, 10, mouseX, mouseY, 220);
        grad.addColorStop(0, 'rgba(0, 240, 255, 0.14)');
        grad.addColorStop(0.5, 'rgba(204, 51, 255, 0.06)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (const s of stars) {
          s.y += s.speed;
          s.phase += 0.03;
          if (s.y > canvas.height) {
            s.y = 0;
            s.x = Math.random() * canvas.width;
          }
          const alpha = 0.4 + 0.5 * Math.sin(s.phase);
          ctx.fillStyle = `rgba(220, 240, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();

          const dx = s.x - mouseX;
          const dy = s.y - mouseY;
          const dist = Math.hypot(dx, dy);
          if (dist < 110) {
            ctx.strokeStyle = `rgba(0, 240, 255, ${(1 - dist / 110) * 0.35})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(mouseX, mouseY);
            ctx.stroke();
          }
        }

        for (let i = trail.length - 1; i >= 0; i--) {
          const p = trail[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.025;
          if (p.life <= 0) {
            trail.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.2 * p.life, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  private openRecordsModal() {
    const modal = document.getElementById('modal-records');
    const body = document.getElementById('records-body');
    if (!modal || !body) return;

    const raw = localStorage.getItem('space_td_records');
    const records: Array<{ score: number; waves: number; kills: number; damage: number; date: string }> =
      raw ? JSON.parse(raw) : [];

    if (records.length === 0) {
      body.innerHTML = `<p style="text-align:center;color:#94a3b8;">Пока нет сохранённых рекордов.</p>`;
    } else {
      body.innerHTML = records.map((r, idx) => `
        <div class="cyber-card" style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <strong style="color:#00f0ff;">#${idx + 1} — ${r.score} очков</strong>
            <div style="font-size:12px;color:#cbd5e1;">Волн: <b>${r.waves}</b> | Убито: <b>${r.kills}</b> | Урон: <b>${r.damage}</b></div>
          </div>
          <span style="font-size:11px;color:#64748b;">${r.date}</span>
        </div>
      `).join('');
    }
    modal.classList.remove('hidden');
  }

  public showGameOver(waves: number, kills: number, damage: number, score: number = 0) {
    const raw = localStorage.getItem('space_td_records');
    const records: Array<{ score: number; waves: number; kills: number; damage: number; date: string }> =
      raw ? JSON.parse(raw) : [];
    records.push({
      score,
      waves,
      kills,
      damage,
      date: new Date().toLocaleDateString('ru-RU')
    });
    records.sort((a, b) => b.score - a.score);
    localStorage.setItem('space_td_records', JSON.stringify(records.slice(0, 10)));
    const modal = document.getElementById('modal-gameover');
    if (!modal) return;
    document.getElementById('go-stat-waves')!.textContent = `${waves}`;
    document.getElementById('go-stat-kills')!.textContent = `${kills}`;
    document.getElementById('go-stat-damage')!.textContent = `${damage}`;
    modal.classList.remove('hidden');
  }

  public hideGameOver() {
    document.getElementById('modal-gameover')?.classList.add('hidden');
  }
}
