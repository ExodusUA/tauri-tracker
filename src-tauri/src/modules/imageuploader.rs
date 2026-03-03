use reqwest::{header::CONTENT_TYPE, Client};
use serde::Deserialize;
use std::fs::{self, File};
use std::io::Read;
use std::path::Path;
use std::time::{Duration, SystemTime};
use tauri::{command, AppHandle};
use url::Url;

#[derive(Deserialize, Debug)]
pub struct PresignedUrl {
    #[serde(rename = "fileName")]
    file_name: String,
    url: String,
}

#[command]
pub async fn upload_files_to_s3(
    app_handle: AppHandle,
    urls: Vec<PresignedUrl>,
) -> Result<(), String> {
    println!("Starting upload_files_to_s3 function");
    println!("Received URLs: {:?}", urls);

    let client = Client::new();

    for presigned in &urls {
        let file_name = &presigned.file_name;

        println!("Processing file: {}", file_name);

        let app_data_path = app_handle.path_resolver().app_data_dir().ok_or_else(|| {
            eprintln!("Failed to find app data directory");
            "Failed to find app data directory".to_string()
        })?;

        println!("App data path: {}", app_data_path.display());

        let full_file_path = app_data_path.join(&file_name);

        // Check if the file exists
        if !full_file_path.exists() {
            println!("File does not exist: {}", full_file_path.display());
            return Err(format!("File does not exist: {}", full_file_path.display()));
        }

        let presigned_url = &presigned.url;

        println!("Uploading file: {}", full_file_path.display());

        // Open the file to upload
        let mut file = File::open(&full_file_path).map_err(|e| {
            format!(
                "Failed to open file '{}': {}",
                full_file_path.display(),
                e
            )
        })?;

        // Read the file into a buffer
        let mut buffer = Vec::new();
        file.read_to_end(&mut buffer).map_err(|e| {
            format!(
                "Failed to read file '{}': {}",
                full_file_path.display(),
                e
            )
        })?;

        println!("File read successfully: {}", full_file_path.display());
        println!("Uploading to URL: {}", presigned_url);

        // Parse the presigned URL to extract the Content-Type parameter
        let url = Url::parse(presigned_url).map_err(|e| format!("Invalid URL: {}", e))?;
        let content_type = url
            .query_pairs()
            .find(|(key, _)| key == "Content-Type")
            .map(|(_, value)| value.to_string())
            .unwrap_or_else(|| "application/octet-stream".to_string());

        println!("Using Content-Type: {}", content_type);

        // Perform the PUT request to upload the file with the Content-Type header
        let response = client
            .put(presigned_url)
            .header(CONTENT_TYPE, content_type.clone())
            .body(buffer)
            .send()
            .await
            .map_err(|e| {
                format!(
                    "Failed to upload file '{}': {}",
                    full_file_path.display(),
                    e
                )
            })?;

        if response.status().is_success() {
            println!("Successfully uploaded file: {}", full_file_path.display());
        } else {
            let status = response.status();
            let text = response
                .text()
                .await
                .unwrap_or_else(|_| "No response body".to_string());
            println!(
                "Failed to upload file '{}'. Status: {}",
                full_file_path.display(),
                status
            );
            println!("Response body: {}", text);

            return Err(format!(
                "Failed to upload file '{}'. Status: {}. Response: {}",
                full_file_path.display(),
                status,
                text
            ));
        }
    }

    // After uploading, remove old screenshot files more than a day old
    remove_old_screenshots(&app_handle)?;

    Ok(())
}

// Function to remove screenshot files more than a day old
fn remove_old_screenshots(app_handle: &AppHandle) -> Result<(), String> {
    let app_data_path = app_handle.path_resolver().app_data_dir().ok_or_else(|| {
        eprintln!("Failed to find app data directory");
        "Failed to find app data directory".to_string()
    })?;

    let entries = fs::read_dir(&app_data_path).map_err(|e| {
        format!(
            "Failed to read app data directory '{}': {}",
            app_data_path.display(),
            e
        )
    })?;

    let now = SystemTime::now();

    for entry in entries {
        let entry = entry.map_err(|e| format!("Failed to read directory entry: {}", e))?;
        let path = entry.path();

        if path.is_file() {
            if let Some(file_name) = path.file_name().and_then(|f| f.to_str()) {
                if file_name.starts_with("screenshot_") && (file_name.ends_with(".jpg") || file_name.ends_with(".png")) {
                    // Extract datetime from filename
                    // Filename format: screenshot_YYYYMMDDHHMMSS.png
                    let datetime_str = &file_name[11..25]; // Extract the datetime part
                    if let Ok(file_time) = chrono::NaiveDateTime::parse_from_str(
                        datetime_str,
                        "%Y%m%d%H%M%S",
                    ) {
                        let file_time = chrono::DateTime::<chrono::Utc>::from_utc(
                            file_time,
                            chrono::Utc,
                        );
                        let file_system_time = SystemTime::UNIX_EPOCH
                            + Duration::from_secs(file_time.timestamp() as u64);

                        if now
                            .duration_since(file_system_time)
                            .unwrap_or(Duration::ZERO)
                            >= Duration::from_secs(86400)
                        {
                            // File is more than a day old, delete it
                            fs::remove_file(&path).map_err(|e| {
                                format!("Failed to remove file '{}': {}", path.display(), e)
                            })?;
                            println!("Removed old screenshot file: {}", path.display());
                        }
                    } else {
                        println!(
                            "Failed to parse datetime from filename: {}",
                            file_name
                        );
                    }
                }
            }
        }
    }

    Ok(())
}
