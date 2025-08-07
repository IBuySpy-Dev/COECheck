/**
 * Moment.js to Day.js Compatibility Shim
 * Provides basic compatibility for common moment.js functions
 */

// Only create moment shim if moment doesn't exist but dayjs does
if (typeof moment === 'undefined' && typeof dayjs !== 'undefined') {
    
    // Extend dayjs with required plugins
    if (typeof dayjs.extend === 'function') {
        if (typeof dayjs_plugin_advancedFormat !== 'undefined') {
            dayjs.extend(dayjs_plugin_advancedFormat);
        }
        if (typeof dayjs_plugin_utc !== 'undefined') {
            dayjs.extend(dayjs_plugin_utc);
        }
    }
    
    // Create moment-like function
    window.moment = function(input, format) {
        if (arguments.length === 0) {
            return dayjs();
        }
        if (format) {
            return dayjs(input, format);
        }
        return dayjs(input);
    };
    
    // Static methods
    window.moment.utc = function(input, format) {
        if (format) {
            return dayjs.utc(input, format);
        }
        return dayjs.utc(input);
    };
    
    window.moment.unix = function(timestamp) {
        return dayjs.unix(timestamp);
    };
    
    window.moment.now = function() {
        return dayjs().valueOf();
    };
    
    window.moment.isDate = function(obj) {
        return obj instanceof Date;
    };
    
    window.moment.isDayjs = function(obj) {
        return dayjs.isDayjs(obj);
    };
    
    // Add isMoment for compatibility
    window.moment.isMoment = function(obj) {
        return dayjs.isDayjs(obj);
    };
    
    // Locale support
    window.moment.locale = function(locale) {
        if (locale) {
            dayjs.locale(locale);
            return locale;
        }
        return dayjs.locale();
    };
    
    // Add calendar support manually since Day.js doesn't have it by default
    // This implements basic calendar functionality similar to moment.js
    const calendarTime = {
        sameDay: 'Today',
        nextDay: 'Tomorrow', 
        nextWeek: 'dddd',
        lastDay: 'Yesterday',
        lastWeek: 'Last dddd',
        sameElse: 'M/D/YYYY'
    };
    
    // Enhance the dayjs instances returned by moment() with calendar function
    const originalMoment = window.moment;
    window.moment = function(input, format) {
        const dayjsInstance = originalMoment(input, format);
        
        // Add calendar method to the instance
        if (dayjsInstance && typeof dayjsInstance === 'object') {
            // Override format method to ensure compatibility
            const originalFormat = dayjsInstance.format;
            dayjsInstance.format = function(formatString) {
                // Handle moment.js specific format tokens that differ from Day.js
                if (formatString) {
                    // Convert moment.js 'Do' to Day.js compatible format
                    let adjustedFormat = formatString.replace(/Do/g, 'Do');
                    return originalFormat.call(this, adjustedFormat);
                }
                return originalFormat.call(this);
            };
            
            dayjsInstance.calendar = function() {
                const now = dayjs();
                const diffDays = this.diff(now, 'day', true);
                
                if (Math.abs(diffDays) < 1) {
                    return 'Today at ' + this.format('h:mm A');
                } else if (diffDays < 0 && diffDays > -1) {
                    return 'Yesterday at ' + this.format('h:mm A');
                } else if (diffDays > 0 && diffDays < 1) {
                    return 'Tomorrow at ' + this.format('h:mm A');
                } else if (diffDays <= -1 && diffDays > -7) {
                    return 'Last ' + this.format('dddd') + ' at ' + this.format('h:mm A');
                } else if (diffDays >= 1 && diffDays < 7) {
                    return this.format('dddd') + ' at ' + this.format('h:mm A');
                } else {
                    return this.format('M/D/YYYY');
                }
            };
        }
        
        return dayjsInstance;
    };
    
    // Copy over static methods
    Object.keys(originalMoment).forEach(key => {
        window.moment[key] = originalMoment[key];
    });
    
    console.log('Moment.js compatibility shim loaded - using Day.js with calendar support');
} else if (typeof moment !== 'undefined') {
    console.log('Using native Moment.js');
} else {
    console.warn('Neither Moment.js nor Day.js found');
}
