// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::{engine::general_purpose, Engine};
use device_query::{DeviceEvents, DeviceState};
use image::codecs::png::{CompressionType, FilterType as PngFilterType, PngEncoder};
use image::codecs::jpeg::JpegEncoder;
use image::imageops::{resize, FilterType as ImageOpsFilterType};
use image::{ImageBuffer, ImageEncoder, Rgba};
use screenshots::Screen;
use std::fs::File;
use std::io::Read;
use std::sync::{
    atomic::{AtomicBool, AtomicUsize, Ordering},
    Arc, Mutex,
};
use std::time::{Duration, Instant};
use tauri::{Manager, State};
use tokio::task;

// Import file from crate modules/imageuploader.rs
mod modules;
use modules::imageuploader::upload_files_to_s3;

#[derive(Clone)]
struct AppState {
    stop_signal: Arc<AtomicBool>,
    mouse_click_count: Arc<AtomicUsize>,
    mouse_move_count: Arc<AtomicUsize>,
    key_press_count: Arc<AtomicUsize>,
}

#[tokio::main]
async fn main() {
    let device_state = DeviceState::new();

    let mouse_click_count = Arc::new(AtomicUsize::new(0));
    let mouse_move_count = Arc::new(AtomicUsize::new(0));
    let key_press_count = Arc::new(AtomicUsize::new(0));

    let mouse_click_count_clone = mouse_click_count.clone();
    let mouse_move_count_clone = mouse_move_count.clone();
    let key_press_count_clone = key_press_count.clone();

    // Mutex to protect the last mouse move time
    let last_mouse_move_time = Arc::new(Mutex::new(Instant::now() - Duration::from_secs(1)));
    let last_mouse_move_time_clone = last_mouse_move_time.clone();

    // Keep the guards alive to maintain event subscriptions
    let mouse_down_guard = device_state.on_mouse_down(move |_button| {
        mouse_click_count_clone.fetch_add(1, Ordering::SeqCst);
    });

    let mouse_move_guard = device_state.on_mouse_move(move |_position| {
        let mut last_time = last_mouse_move_time_clone.lock().unwrap();
        if last_time.elapsed() >= Duration::from_secs(1) {
            mouse_move_count_clone.fetch_add(1, Ordering::SeqCst);
            *last_time = Instant::now();
        }
    });

    let key_down_guard = device_state.on_key_down(move |_key| {
        key_press_count_clone.fetch_add(1, Ordering::SeqCst);
    });

    // Keep the event guards in a variable to prevent them from being dropped
    let _event_guards = (mouse_down_guard, mouse_move_guard, key_down_guard);

    let state = AppState {
        stop_signal: Arc::new(AtomicBool::new(false)),
        mouse_click_count,
        mouse_move_count,
        key_press_count,
    };

    // Run the Tauri application
    tauri::Builder::default()
        .manage(state)
        .invoke_handler(tauri::generate_handler![
            take_screenshot,
            stop_screenshot,
            upload_files_to_s3,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

// Function to save screenshot and emit base64 to React frontend
fn emit_base64_image(
    app_handle: &tauri::AppHandle,
    screenshot_path: &std::path::Path,
) -> Result<(), String> {
    // Read the saved image file
    let mut file = File::open(screenshot_path).map_err(|_| "Failed to open file")?;
    let mut buffer = Vec::new();
    file.read_to_end(&mut buffer)
        .map_err(|_| "Failed to read file")?;

    // Convert the image buffer to base64
    let base64_image = general_purpose::STANDARD.encode(&buffer);

    // Emit the base64 image to the frontend
    app_handle
        .emit_all("screenshot-saved", base64_image)
        .map_err(|e| format!("Failed to emit event: {}", e))?;

    Ok(())
}

#[tauri::command]
async fn take_screenshot(
    app_handle: tauri::AppHandle,
    state: State<'_, AppState>,
) -> Result<(Vec<usize>, String), String> {
    state.stop_signal.store(false, Ordering::SeqCst);

    let mouse_click_count = state.mouse_click_count.clone();
    let mouse_move_count = state.mouse_move_count.clone();
    let key_press_count = state.key_press_count.clone();

    let result = task::spawn_blocking(move || {
        // Capture screenshot using the screenshots crate
        let screens = Screen::all().map_err(|e| {
            eprintln!("Failed to get screens: {}", e);
            format!("Failed to get screens: {}", e)
        })?;
        let screen = screens.first().ok_or_else(|| {
            eprintln!("No screens found");
            "No screens found".to_string()
        })?;

        let image = screen.capture().map_err(|e| {
            eprintln!("Failed to capture screen: {}", e);
            format!("Failed to capture screen: {}", e)
        })?;

        // Convert the captured image to an ImageBuffer for saving
        let buffer = ImageBuffer::<Rgba<u8>, Vec<u8>>::from_raw(
            image.width(),
            image.height(),
            image.to_vec(),
        )
        .ok_or_else(|| {
            eprintln!("Failed to create image buffer");
            "Failed to create image buffer".to_string()
        })?;

        // Resize the image to reduce size (e.g., 50% of original dimensions)
        let resized_buffer = resize(
            &buffer,
            buffer.width() / 2,
            buffer.height() / 2,
            ImageOpsFilterType::Triangle,
        );

        let datetime = chrono::Utc::now();
        let filename = format!("screenshot_{}.jpg", datetime.format("%Y%m%d%H%M%S"));

        // Use app_data_dir for cross-platform file saving
        let app_data_path = tauri::api::path::app_data_dir(&app_handle.config())
            .ok_or_else(|| {
                eprintln!("Failed to find app data directory");
                "Failed to find app data directory".to_string()
            })?;

        // Ensure the directory exists
        if !app_data_path.exists() {
            std::fs::create_dir_all(&app_data_path).map_err(|e| {
                eprintln!("Failed to create app data directory: {}", e);
                format!("Failed to create app data directory: {}", e)
            })?;
        }

        let screenshot_path = app_data_path.join(&filename);

        // Save the image as JPEG with specified quality
        let file = File::create(&screenshot_path).map_err(|e| {
            eprintln!("Couldn't create file: {}", e);
            format!("Couldn't create file: {}", e)
        })?;
        let mut encoder = JpegEncoder::new_with_quality(file, 60); // Adjust quality as needed
        encoder
            .encode_image(&resized_buffer)
            .map_err(|e| {
                eprintln!("Failed to save image as JPEG: {}", e);
                format!("Failed to save image as JPEG: {}", e)
            })?;

        println!("Screenshot saved as {}", screenshot_path.display());

        // Emit the base64-encoded image after saving
        emit_base64_image(&app_handle, &screenshot_path).map_err(|e| {
            eprintln!("Failed to emit base64 image: {}", e);
            e
        })?;

        // Retrieve and reset counts atomically
        let mouse_click = mouse_click_count.swap(0, Ordering::SeqCst);
        let mouse_move = mouse_move_count.swap(0, Ordering::SeqCst);
        let keyboard_press = key_press_count.swap(0, Ordering::SeqCst);

        Ok((
            vec![mouse_click, mouse_move, keyboard_press],
            screenshot_path.to_string_lossy().to_string(),
        ))
    })
    .await;

    result.unwrap_or_else(|e| {
        eprintln!("Task panicked: {:?}", e);
        Err(format!("Task panicked: {:?}", e))
    })
}

#[tauri::command]
fn stop_screenshot(state: State<'_, AppState>) {
    state.stop_signal.store(true, Ordering::SeqCst);
    println!("Stop signal sent to screenshot process.");
}
