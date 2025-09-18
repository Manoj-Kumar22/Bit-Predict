import os
from flask import Flask, render_template, jsonify
import pandas as pd
import numpy as np
from datetime import datetime

app = Flask(__name__)

def load_data():
    try:
        print("Loading data from Modified Bitcoin Historical Data.csv...")
        # Read CSV with specific columns and skip empty columns
        df = pd.read_csv('Modified Bitcoin Historical Data.csv', 
                        usecols=['Currency', 'Date', 'Price', 'Open', 'High', 'Low'],
                        skipinitialspace=True,
                        skip_blank_lines=True,
                        encoding='utf-8')
        
        print("Initial data shape:", df.shape)
        print("Columns:", df.columns.tolist())
        
        # Filter for BTC data
        df = df[df['Currency'] == 'BTC']
        print("After BTC filter shape:", df.shape)
        
        # Convert Date column to datetime
        df['Date'] = pd.to_datetime(df['Date'])
        print("Date conversion successful")
        
        # Convert price columns to numeric, removing any commas
        for col in ['Price', 'Open', 'High', 'Low']:
            df[col] = pd.to_numeric(df[col].astype(str).str.replace(',', ''), errors='coerce')
            print(f"Converted {col} to numeric. Non-null values: {df[col].count()}")
        
        # Remove any rows with missing values
        df = df.dropna()
        print("Final data shape after cleaning:", df.shape)
        
        # Set Date as index for resampling
        df.set_index('Date', inplace=True)
        print("Date set as index")
        
        # Print sample of processed data
        print("\nSample of processed data:")
        print(df.head())
        
        return df
    except Exception as e:
        print(f"Error loading data: {str(e)}")
        import traceback
        print("Full traceback:")
        print(traceback.format_exc())
        return None

def calculate_yearly_changes(df):
    if df is None:
        return []
    
    try:
        yearly_data = []
        for year in sorted(df.index.year.unique(), reverse=True):  # Sort years in descending order
            year_data = df[df.index.year == year]
            
            if len(year_data) > 0:
                start_price = float(year_data.iloc[0]['Price'])
                end_price = float(year_data.iloc[-1]['Price'])
                highest_price = float(year_data['High'].max())
                lowest_price = float(year_data['Low'].min())
                avg_price = float(year_data['Price'].mean())
                volatility = float(year_data['Price'].std())
                # Add daily prices for the year (as a list)
                daily_prices = year_data['Price'].tolist()
                
                yearly_data.append({
                    'year': int(year),
                    'start_price': start_price,
                    'end_price': end_price,
                    'yearly_change': end_price - start_price,
                    'yearly_change_pct': ((end_price - start_price) / start_price) * 100,
                    'highest_price': highest_price,
                    'lowest_price': lowest_price,
                    'avg_price': avg_price,
                    'volatility': volatility,
                    'trading_days': int(len(year_data)),
                    'daily_prices': daily_prices  # <-- new field for frontend
                })
        
        print(f"Calculated yearly changes for {len(yearly_data)} years")
        print("Sample yearly data:", yearly_data[0] if yearly_data else "No data")
        return yearly_data
    except Exception as e:
        print(f"Error calculating yearly changes: {str(e)}")
        import traceback
        print("Full traceback:")
        print(traceback.format_exc())
        return []

def get_model_results():
    try:
        print("\nGetting model results...")
        df = load_data()
        if df is None:
            print("Data loading failed")
            return {
                'yearly_changes': [],
                'overall_stats': {
                    'daily_avg': 0,
                    'weekly_avg': 0,
                    'monthly_avg': 0,
                    'quarterly_avg': 0,
                    'highest_price': 0,
                    'lowest_price': 0,
                    'total_days': 0
                }
            }
        
        print("Calculating yearly changes...")
        yearly_changes = calculate_yearly_changes(df)
        
        print("Calculating overall statistics...")
        # Calculate overall statistics
        overall_stats = {
            'daily_avg': float(df['Price'].mean()),
            'weekly_avg': float(df['Price'].resample('W').mean().mean()),
            'monthly_avg': float(df['Price'].resample('M').mean().mean()),
            'quarterly_avg': float(df['Price'].resample('Q').mean().mean()),
            'highest_price': float(df['High'].max()),
            'lowest_price': float(df['Low'].min()),
            'total_days': int(len(df))
        }
        
        print("Data processing completed successfully")
        print("Overall stats:", overall_stats)
        return {
            'yearly_changes': yearly_changes,
            'overall_stats': overall_stats
        }
    except Exception as e:
        print(f"Error in get_model_results: {str(e)}")
        import traceback
        print("Full traceback:")
        print(traceback.format_exc())
        return {
            'yearly_changes': [],
            'overall_stats': {
                'daily_avg': 0,
                'weekly_avg': 0,
                'monthly_avg': 0,
                'quarterly_avg': 0,
                'highest_price': 0,
                'lowest_price': 0,
                'total_days': 0
            }
        }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/predictions')
def get_predictions():
    try:
        results = get_model_results()
        print("Sending response:", results)
        if not results['yearly_changes']:
            print("Warning: No yearly changes data available")
        if not results['overall_stats']:
            print("Warning: No overall stats available")
        return jsonify(results)
    except Exception as e:
        print(f"Error in get_predictions: {str(e)}")
        return jsonify({
            'error': str(e),
            'yearly_changes': [],
            'overall_stats': {
                'daily_avg': 0,
                'weekly_avg': 0,
                'monthly_avg': 0,
                'quarterly_avg': 0,
                'highest_price': 0,
                'lowest_price': 0,
                'total_days': 0
            }
        })

if __name__ == '__main__':
    app.run(debug=True)



