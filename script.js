// We'll capture the IP on load and reuse it when fetching details
let capturedIP = "";

// Fetch IP address on load
fetch("https://api.ipify.org?format=json")
  .then(res => res.json())
  .then(data => {
    capturedIP = data.ip;
    document.getElementById("ip").textContent = data.ip;
    document.getElementById("ip2").textContent = data.ip;
  })
  .catch(err => {
    console.error('Failed to fetch IP:', err);
    document.getElementById("ip").textContent = 'Unavailable';
  });

// Helper to format time for a timezone
function formatTimeForTimezone(timezone) {
  try {
    const now = new Date();
    // Use toLocaleString with timeZone to get correct local time
    return now.toLocaleString('en-US', { timeZone: timezone });
  } catch (e) {
    return new Date().toLocaleString();
  }
}

// On button click, fetch location details using captured IP
document.getElementById("getStarted").addEventListener("click", () => {
  const ipToUse = capturedIP || '';
  // Use IP-based endpoint. If for some reason capturedIP is empty, fall back to caller IP.
  const ipapiURL = ipToUse ? `https://ipapi.co/${ipToUse}/json/` : `https://ipapi.co/json/`;

  fetch(ipapiURL)
    .then(res => res.json())
    .then(data => {
      document.getElementById("beforeClick").classList.add("hidden");
      document.getElementById("afterClick").classList.remove("hidden");

      // Fill details
      document.getElementById("lat").textContent = data.latitude || 'N/A';
      document.getElementById("lon").textContent = data.longitude || 'N/A';
      document.getElementById("city").textContent = data.city || 'N/A';
      document.getElementById("region").textContent = data.region || 'N/A';
      document.getElementById("org").textContent = data.org || 'N/A';
      document.getElementById("hostname").textContent = data.hostname || 'N/A';
      document.getElementById("timezone").textContent = data.timezone || 'N/A';

      // Show live time in user's timezone (updates every second)
      const timezone = data.timezone;
      const dateEl = document.getElementById("datetime");
      function updateTime() {
        dateEl.textContent = timezone ? formatTimeForTimezone(timezone) : new Date().toLocaleString();
      }
      updateTime();
      // Clear any previous interval if present
      if (window._po_time_interval) clearInterval(window._po_time_interval);
      window._po_time_interval = setInterval(updateTime, 1000);

      // Map (embed). Using q=lat,lon places a marker/pin on the map.
      if (data.latitude && data.longitude) {
        document.getElementById("map").innerHTML = `
          <iframe
            src="https://www.google.com/maps?q=${data.latitude},${data.longitude}&z=14&output=embed"
            allowfullscreen
            loading="lazy">
          </iframe>`;
      } else {
        document.getElementById("map").textContent = 'Map unavailable';
      }

      // Post office info
      const pincode = data.postal;
      document.getElementById("pincode").textContent = pincode || 'N/A';

      const postOfficeListEl = document.getElementById('postOfficeList');
      const searchInput = document.getElementById('search');
      postOfficeListEl.innerHTML = ''; // clear

      if (!pincode) {
        document.getElementById('msg').textContent = 0;
        postOfficeListEl.innerHTML = '<li>No pincode available to fetch post offices.</li>';
        return;
      }

      fetch(`https://api.postalpincode.in/pincode/${pincode}`)
        .then(res => res.json())
        .then(pincodeData => {
          const entry = pincodeData && pincodeData[0];
          const postOffices = entry && entry.PostOffice ? entry.PostOffice : [];
          document.getElementById('msg').textContent = postOffices.length;

          if (!postOffices.length) {
            postOfficeListEl.innerHTML = '<li>No post offices found for this pincode.</li>';
            return;
          }

          // Render list
          postOffices.forEach(po => {
            const li = document.createElement('li');
            li.className = 'post-office';
            // store searchable text in data attributes for faster filtering
            li.dataset.name = (po.Name || '').toLowerCase();
            li.dataset.branch = (po.BranchType || '').toLowerCase();
            li.innerHTML = `
              <strong>${po.Name}</strong> <small>(${po.BranchType})</small>
              <div>${po.Block ? po.Block + ', ' : ''}${po.District ? po.District + ', ' : ''}${po.State ? po.State + ' - ' : ''}${po.Pincode || ''}</div>
              <div>Delivery Status: ${po.DeliveryStatus || 'N/A'}</div>
            `;
            postOfficeListEl.appendChild(li);
          });

          // Search/filter functionality
          searchInput.value = '';
          searchInput.addEventListener('input', (e) => {
            const q = (e.target.value || '').toLowerCase().trim();
            const items = postOfficeListEl.querySelectorAll('.post-office');
            items.forEach(item => {
              const name = item.dataset.name || '';
              const branch = item.dataset.branch || '';
              const match = !q || name.includes(q) || branch.includes(q);
              item.style.display = match ? '' : 'none';
            });
          });
        })
        .catch(err => {
          console.error('Failed to fetch post offices:', err);
          postOfficeListEl.innerHTML = '<li>Failed to fetch post offices.</li>';
          document.getElementById('msg').textContent = 0;
        });
    })
    .catch(err => {
      console.error('Failed to fetch IP info:', err);
      alert('Failed to retrieve location information. See console for details.');
    });
});
